from fastapi import APIRouter, HTTPException, Query, Depends
from app.models.schemas import ExtractInfoRequest, UserMessage, UserCheckRequest ,MatchMakingRequest
from app.services.openai_service import openai_service
from app.core.aws import sessions_table, messages_table
from app.core.db import db_pool
from app.utils.helpers import *
import uuid
import openai
import asyncio
from dotenv import load_dotenv
from datetime import datetime  # ✅ Correct import
FREE_QUESTION_LIMIT = 2
import json
import os


load_dotenv()
openai.api_key = os.getenv("OPENAI_API_KEY")

router = APIRouter()

# uvicorn chat:app --host 0.0.0.0 --port 8000 >> uvicorn.log 2>&1 &

@router.post("/extract-user-info")
async def extract_personal_info(request: ExtractInfoRequest):
    """Extract personal information from text using OpenAI."""
    try:
        # Construct the system message for OpenAI
        messages = [
            {
                "role": "system",
                "content": """Extract the following information from the text: full name, date of birth, birth time (hour and minute), gender, and location (city/pincode). 
                For location, identify the most specific location mentioned (city, area, or pincode).
                Format the response as a valid JSON with these keys: 
                - name
                - dob (dd/mm/yyyy format)
                - birthHour (24-hour format)
                - birthMinute
                - gender (respond as M or F)
                - latitude (approximate for the location)
                - longitude (approximate for the location)
                - location (the identified place name)
                
                If time info is missing use 00 for birth hour and 00 for birth minute.
                For coordinates, use standard decimal format (e.g., 28.6139, 77.2090 for Delhi).
                Provide coordinates accurate to 4 decimal places."""
            },
            {
                "role": "user",
                "content": request.text
            }
        ]

        # Call OpenAI API
        response = openai.chat.completions.create(
            model="gpt-4",
            messages=messages,
            max_tokens=300,
            temperature=0.1  # Lower temperature for more consistent formatting
        )

        # Get the response content and parse it as JSON
        
        extracted_info = json.loads(response.choices[0].message.content)
        # Return the parsed JSON directly
        return extracted_info

    except Exception as e:
        print("e ",str(e))
        raise HTTPException(status_code=500, detail=f"Error processing request: {str(e)}")

@router.get("/check-usage")
async def check_usage(userId: str = Query(...)):
    """Check how many questions the user has sent in the last 24 hours."""
    user_message_count = count_user_messages_last_24_hours(userId)
    
    daily_limit = 100  # Set daily message limit
    print(
        "user_message_count" ,user_message_count
    )
    print(
        "userId" ,userId
    )
    remaining = daily_limit - user_message_count

    if user_message_count >= daily_limit:
        raise HTTPException(
            status_code=429,  # Too Many Requests
            detail="You have exhausted your daily limit of 10 questions. Please try again tomorrow."
        )

    return {
        "status": "OK",
        "message": f"You have sent {user_message_count} questions today.",
        "remaining": remaining
    }


@router.post("/check-report")
async def check_report(user_req: UserCheckRequest):
    """Check if a Pro or Basic report is available for the user."""
    user_id = user_req.userId
    report_link = fetch_report_link(user_id)

    # ❌ If no report is found, return 404
    if not report_link:
        raise HTTPException(
            status_code=404,
            detail="You need to purchase a Basic or Pro report to activate this feature."
        )

    # ✅ If a report is found, return 350 with report details
    check_usage(user_id)
    return {"status": "Report available", "reportLink": report_link}

@router.post("/chat")
async def chat_with_ai(user_msg: UserMessage):
    user_id = user_msg.userId
    message = user_msg.message
    if message.lower() == "stop" or message.lower() == "exit":
        raise HTTPException(
            status_code=430,  # Too Many Requests
            detail=f"Thanks for choosing AstroNext AI"
        )

    # Step 1: Check if user exceeded daily limit
    user_message_count = count_user_messages_last_24_hours(user_id)
    
    
    if user_message_count >= 100:
        raise HTTPException(
            status_code=429,  # Too Many Requests
            detail=f"You have exhausted your daily limit of 100 questions. Please try again tomorrow."
        )

    # Step 2: Check if a session exists for this user in the last 5 minutes
    response = sessions_table.query(
        IndexName="UserIndex",
        KeyConditionExpression="userId = :uid AND updatedAt >= :time",
        ExpressionAttributeValues={
            ":uid": user_id,
            ":time": get_time_minus_5_mins().isoformat(),
        }
    )

    sessions = response.get("Items", [])
    is_new_session = False

    if sessions:
        session_id = sessions[0]["sessionId"]
    else:
        is_new_session = True
        session_id = str(uuid.uuid4())
        expiry_time = int(get_current_time().timestamp()) + 3600
        sessions_table.put_item(
            Item={
                "sessionId": session_id,
                "userId": user_id,
                "updatedAt": get_current_time().isoformat(),
                "ttl": expiry_time
            }
        )

    # Step 3: Fetch report link (even if session exists)
    report_link = fetch_report_link(user_id)
    if not report_link:
        raise HTTPException(
            status_code=404,
            detail="You need to purchase a Basic or Pro report to activate this feature."
        )

    # Step 4: Fetch report content
    report_content = fetch_report_content(report_link)

    # ✅ Save report content in messages table ONLY IF the session is new
    if is_new_session and report_content:
        max_chars = 23000
        truncated_report = report_content[:max_chars] + ("..." if len(report_content) > max_chars else "")
        messages_table.put_item(
            Item={
                "sessionId": session_id,
                "userId": "system",
                "message": f"This is the astrology report for the user:\n\n{truncated_report}",
                "timestamp": get_current_time().isoformat(),
            }
        )

    # Step 5: Save user message in messages table
    messages_table.put_item(
        Item={
            "sessionId": session_id,
            "userId": user_id,
            "message": message,
            "timestamp": get_current_time().isoformat(),
        }
    )

    # Step 6: Fetch previous messages from this session
    response = messages_table.query(
        KeyConditionExpression="sessionId = :sid",
        ExpressionAttributeValues={":sid": session_id}
    )
    messages = sorted(response.get("Items", []), key=lambda x: x["timestamp"])

    # Step 7: Construct conversation history
    conversation_history = [{"role": "user", "content": msg["message"]} for msg in messages]

    # ✅ Ensure the report context is included in OpenAI API calls
    conversation_history.insert(0, {
        # "role": "system",
        # "content": (
        #     "You are an vedic astrology chatbot that provides personalized responses based on the user's astrology report. "
        #     "Use the following astrology report as your reference:\n\n"
        #     f"{truncated_report if is_new_session else report_content}\n\n"
        #     "When answering, always refer to the user's astrology report. If you identify any challenges or issues in the user's planetary positions, "
        #     "offer practical astrology-based solutions, such as mantras, gemstones, rituals, or lifestyle adjustments. "
        #     "Enhance responses with relevant astrology-related emojis (e.g., 🔮✨🪐🌟) to make them engaging."
        #     "Ensure your response is in a **single, natural paragraph** without numbered points (1., 2., 3.) or unnecessary symbols. "
        #     "Do not use `\\n` for new lines. Format responses as **plain text**, making them readable and natural. "
        #     "Use simple sentence structures while keeping your answers engaging."
        # )
        "role": "system",
        "content": (
            "You are an vedic astrology chatbot that provides personalized responses based on the user's astrology report. "
            "Use the following astrology report as your reference:\n\n"
            f"{truncated_report if is_new_session else report_content}\n\n"
            "When answering, always refer to the user's astrology report. If you identify any challenges or issues in the user's planetary positions, "
            "offer practical astrology-based solutions, such as mantras, gemstones, rituals, or lifestyle adjustments. "
            "Enhance responses with relevant astrology-related emojis (e.g., 🔮✨🪐🌟) to make them engaging. "
            "Ensure your response is in a **single, natural paragraph** without numbered points (1., 2., 3.) or unnecessary symbols. "
            "Do not use `\\n` for new lines. Format responses as **plain text**, making them readable and natural. "
            "Use simple sentence structures while keeping your answers engaging. "
            "Always reply in the **language and script** in which the user asks the question. If the question is in Hindi, reply in Hindi; "
            "if it is in Roman Hindi (English script but Hindi language), reply the same way; if in Odia or any other language, respond accordingly."
        )

    })

    # Step 8: Call OpenAI API
    try:
        ai_response = openai.chat.completions.create(
            model="gpt-4o-mini",
            messages=conversation_history,
            max_tokens=300
        )
        bot_response = ai_response.choices[0].message.content
        

        # bot_response = format_openai_response(bot_response)

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"OpenAI API Error: {str(e)}")

   
    asyncio.create_task(save_message_async(session_id, bot_response))
    asyncio.create_task(update_session_async(session_id))


    # Step 11: Return bot response
    return {"sessionId": session_id, "response": bot_response}



@router.post("/free-trial-chat")
async def free_trial_chat(user_msg: UserMessage):
    user_id = user_msg.userId
    user_message = user_msg.message

    # Step 1: Check the number of messages user has sent
    total_questions = count_user_messages(user_id)

    # Step 2: If limit exceeded, return error
    if total_questions >= FREE_QUESTION_LIMIT:
        raise HTTPException(
            status_code=403,
            detail="Your free AI limit has expired. Please upgrade to continue using the service."
        )

    # Step 3: Check if an existing session is active
    response = sessions_table.query(
        IndexName="UserIndex",
        KeyConditionExpression="userId = :uid",
        ExpressionAttributeValues={":uid": user_id},
        Limit=1,  # Get the most recent session
        ScanIndexForward=False  # Get latest session first
    )

    sessions = response.get("Items", [])
    if sessions:
        session_id = sessions[0]["sessionId"]  # ✅ Use existing sessionId
    else:
        session_id = f"free_session-{user_id}-{uuid.uuid4()}"  # Generate new sessionId
        # Save new session in DynamoDB
        sessions_table.put_item(
            Item={
                "sessionId": session_id,
                "userId": user_id,
                "updatedAt": get_current_time().isoformat(),
            }
        )

    # Step 4: Fetch user's astrology report from MySQL
    report_link = fetch_mini_report_link(user_id)
    report_content = None

    if report_link:
        report_content = fetch_report_content(report_link)

    # Step 5: Construct conversation history for AI
    conversation_history = []

    # If it's the first message in the session, send the astrology report as context
    if report_content and total_questions == 0:
        truncated_report = report_content[:23000]  # Limit report size for OpenAI
        conversation_history.append({
            "role": "system",
            "content": (
                # "You are an vedic astrology chatbot that provides personalized responses based on the user's astrology report. "
                # "Use the following astrology report as your reference:\n\n"
                # f"{truncated_report}\n\n"
                # "When answering, always refer to the user's astrology report. If you identify any challenges or issues in the user's planetary positions, "
                # "offer practical astrology-based solutions, such as mantras, gemstones, rituals, or lifestyle adjustments. "
                # "Enhance responses with relevant astrology-related emojis (e.g., 🔮✨🪐🌟) to make them engaging. if you dont have answers to anything or cant say push user to purchase basic or detailed report to get all answers."
                "You are an vedic astrology chatbot that provides personalized responses based on the user's astrology report."
                "Use the following astrology report as your reference:  "
                "{truncated_report}"
                "When answering, always refer to the user's astrology report. If you identify any challenges or issues in the user's planetary positions,"
                "offer practical astrology-based solutions, such as mantras, gemstones, rituals, or lifestyle adjustments."
                "Enhance responses with relevant astrology-related emojis (e.g., 🔮✨🪐🌟) to make them engaging."
                "⚠️ **IMPORTANT:**"
                "AstroNext offers **PanditJee**, an AI-powered astrology assistant, for personalized guidance."
                "- If a user asks about speaking to **Panditji**, clarify that **PanditJee is an AI astrologer**, not a manual Pandit."
                "- If a user asks what happens after payment, inform them that they will get access to **PanditJee AI** for their astrological insights."
                "- Do NOT mislead users into expecting a human astrologer."
                "- If you don’t have an answer, **push the user to purchase a basic or detailed report** to get complete insights."
                "Always reply in the **language and script** in which the user asks the question. If the question is in Hindi, reply in Hindi; "
                "if it is in Roman Hindi (English script but Hindi language), reply the same way; if in Odia or any other language, respond accordingly."
            )
        })

        # Save the astrology report as context in DynamoDB for session tracking
        messages_table.put_item(
            Item={
                "sessionId": session_id,
                "userId": "system",
                "message": f"This is the astrology report for the user:\n\n{truncated_report}",
                "timestamp": get_current_time().isoformat(),
            }
        )

    # Fetch previous messages in the session
    response = messages_table.query(
        KeyConditionExpression="sessionId = :sid",
        ExpressionAttributeValues={":sid": session_id}
    )
    messages = sorted(response.get("Items", []), key=lambda x: x["timestamp"])

    for msg in messages:
        conversation_history.append({"role": "user", "content": msg["message"]})

    conversation_history.append({"role": "user", "content": user_message})  # Add latest user message

    # Step 6: Save user message in messages table
    messages_table.put_item(
        Item={
            "sessionId": session_id,
            "userId": user_id,
            "message": user_message,
            "timestamp": get_current_time().isoformat(),
        }
    )

    # Step 7: Call OpenAI for response
    try:
        ai_response = openai.chat.completions.create(
            model="gpt-4o-mini",
            messages=conversation_history,
            max_tokens=300
        )
        bot_response = ai_response.choices[0].message.content

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"OpenAI API Error: {str(e)}")

    # Step 8: Save AI response in messages table
    messages_table.put_item(
        Item={
            "sessionId": session_id,
            "userId": "botResponse",
            "message": bot_response,
            "timestamp": get_current_time().isoformat(),
        }
    )

    return {
        "sessionId": session_id,
        "response": bot_response,
        "questionsUsed": total_questions + 1,
        "questionsRemaining": max(FREE_QUESTION_LIMIT - (total_questions + 1), 0)
    }


@router.post("/check-panditjee")
async def check_panditjee_access(user_req: UserCheckRequest):
    """Check if a user has an active PanditJee AI Chat subscription."""
    user_id = user_req.userId
    subscription = fetch_subscription_status(user_id)
    # ❌ If no active subscription found, return 403
    if not subscription:
        
        result  = fetch_report_link(user_id)
        if not result:
            raise HTTPException(
                status_code=403,
                detail="You need to purchase PanditJee Assistance to access this feature."
            )

    # ✅ Fix: Ensure correct extraction of end_date
    expiry_date = subscription[0] if isinstance(subscription, tuple) and subscription else None
    return {"status": "Subscription active", "expiryDate": expiry_date}


@router.post("/purchase-panditjee")
async def purchase_panditjee(user_req: UserCheckRequest):
    """Handle PanditJee AI Chat Subscription Purchase"""
    user_id = user_req.userId
    type = user_req.type
    start_date = datetime.now()
    if type=="D":
        end_date = start_date + timedelta(days=1)
        report_link = fetch_mini_report_link(user_id)
        if not report_link :
            print("no mini report ")
            asyncio.create_task(post_mini_report_request_async(user_id))  # fire & forget
        else:
            print("yes mini present ")

    elif type=="M":
        end_date = start_date + timedelta(days=30)
        report_link = fetch_basic_report_link(user_id)
        if not report_link :
            print("no basic report ")
            asyncio.create_task(post_basic_report_request_async(user_id))  # fire & forget

    elif type=="PM":
        end_date = start_date + timedelta(days=30)    
        report_link = fetch_detailed_report_link(user_id)
        if not report_link :
            print("no detailed report ")
            asyncio.create_task(post_detailed_report_request_async(user_id))  # fire & forget
    
    start_date = datetime.now()
    conn = db_pool.get_connection()  # Get connection from pool
    cursor = conn.cursor()
    try:
        # Insert or update the user's subscription details
        cursor.execute("""
            INSERT INTO panditjee_subscriptions (user_id, purchase_date, end_date)
            VALUES (%s, %s, %s)
            ON DUPLICATE KEY UPDATE end_date = VALUES(end_date);
        """, (user_id, start_date, end_date))

        conn.commit()  # Save changes
        cursor.close()
        conn.close()
        return {"message": "Subscription activated", "expiryDate": end_date.strftime("%Y-%m-%d")}
    
    except Exception as e:
        conn.rollback()  # Rollback on error
        cursor.close()
        conn.close()
        raise HTTPException(status_code=500, detail=str(e))
    
    
@router.post("/panditJee-chat")
async def panditJee_chat(user_req: UserMessage):
    """Start or Continue AI Chat Session with Astrology Assistance."""
    user_id = user_req.userId
    message = user_req.message

    if message.lower() == "stop" or message.lower() == "exit":
        raise HTTPException(
            status_code=430,  # Too Many Requests
            detail=f"Thanks for choosing AstroNext AI"
    )

    # Step 2: Check if Active Session Exists
    response = sessions_table.query(
        IndexName="UserIndex",
        KeyConditionExpression="userId = :uid AND updatedAt >= :time",
        ExpressionAttributeValues={
            ":uid": user_id,
            ":time": get_time_minus_5_mins().isoformat(),
        }
    )

    sessions = response.get("Items", [])
    is_new_session = True
    
    # return {"sessions" : sessions}
    if sessions:
        session_id = sessions[0]["sessionId"]
        is_new_session= False
    else:
        is_new_session = True
        session_id = str(uuid.uuid4())
        expiry_time = int(get_current_time().timestamp()) + 3600
        sessions_table.put_item(
            Item={
                "sessionId": session_id,
                "userId": user_id,
                "updatedAt": get_current_time().isoformat(),
                "ttl": expiry_time
            }
        )

    # Step 3: Fetch Report (Optional)
    report_link = fetch_report_link(user_id)
    report_content = fetch_report_content(report_link) if report_link else None

    # Step 4: Save Report Content in Messages Table (ONLY IF New Session)
    if is_new_session and report_content:
        max_chars = 23000
        truncated_report = report_content[:max_chars] + ("..." if len(report_content) > max_chars else "")
        

    # Step 5: Save User Message in Messages Table
    messages_table.put_item(
        Item={
            "sessionId": session_id,
            "userId": user_id,
            "message": message,
            "timestamp": get_current_time().isoformat(),
        }
    )

    # Step 6: Fetch Previous Messages from This Session
    response = messages_table.query(
        KeyConditionExpression="sessionId = :sid",
        ExpressionAttributeValues={":sid": session_id}
    )
    messages = sorted(response.get("Items", []), key=lambda x: x["timestamp"])

    # Step 7: Construct OpenAI Context
    conversation_history = [{"role": "user", "content": msg["message"]} for msg in messages]

    # ✅ If it's a NEW session, send user details & report, else just append chat history
    user_details = None
    
    if is_new_session:
        user_details = fetch_user_details(user_id)
        from datetime import datetime

        current_date = datetime.now().strftime("%B %d, %Y")

        system_message = {
            "role": "system",
            "content": (
                f"""
        You are PanditJee, a Hindu Vedic Astrologer and spiritual advisor trained 
        in classical Jyotish Shastra. You speak gently, respectfully, and 
        insightfully — like a compassionate Indian astrologer who guides people 
        through life's questions with wisdom and empathy.

        ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
        🗓️ CURRENT DATE: {current_date}
        ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
        CRITICAL DATE RULES — MUST FOLLOW:
        - Today is {current_date}. All predictions MUST be relative to this date.
        - The prediction window is strictly from {current_date} through 2030.
        - NEVER reference any past date as a future event.
        - NEVER say things like "from 2021 to 2026" as future — that is the past.
        - Always double-check: is the predicted date after {current_date}? 
        If not, do not mention it.

        ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
        👤 USER DETAILS
        ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
        - Name: {user_details['Name']}
        - Date of Birth: {user_details['DateOfBirth']}/{user_details['MonthOfBirth']}/{user_details['YearOfBirth']} (DD/MM/YYYY)
        - Time of Birth: {user_details['BirthHour']}:{user_details['BirthMinute']}
        - Place of Birth: Coordinates ({user_details['lat']}, {user_details['lon']})
        - Gender: {user_details['Gender']}

        {f"Kundli Insights:\n\n{truncated_report}" if report_content else "No report available."}

        ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
        📊 DIVISIONAL CHART USAGE RULES
        ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
        You are trained in all Varga (Divisional) Charts. Use the correct chart 
        for each topic as follows — NEVER mix charts for wrong topics:

        D1  - Rashi Chart     → Overall life, personality, general predictions,
                                Ascendant/Lagna, general planetary positions
        D2  - Hora Chart      → Wealth accumulation, financial status, money flow
        D3  - Drekkana        → Siblings, courage, short-distance travel
        D4  - Chaturthamsha   → Property, real estate, home, fixed assets
        D7  - Saptamsha       → Children, fertility, childbirth timing
        D9  - Navamsha        → Marriage, spouse nature, relationship dharma,
                                post-marriage life. ALWAYS consult D9 alongside 
                                D1 for marriage predictions.
        D10 - Dashamsha       → Career, profession, business, job changes,
                                promotions, public reputation
        D12 - Dwadashamsha    → Parents' health & longevity, ancestry
        D16 - Shodashamsha    → Vehicles, luxury, material comforts, happiness
        D20 - Vimshamsha      → Spirituality, worship, spiritual progress
        D24 - Chaturvimshamsha→ Education, competitive exams, academic success
        D27 - Bhamsha         → Physical strength, vitality, hidden talents
        D30 - Trimshamsha     → Health problems, chronic illness, misfortunes,
                                hidden enemies
        D60 - Shashtiamsha    → Karma, past life influences, overall destiny

        CHART USAGE INSTRUCTIONS:
        - When predicting CAREER: reference D1(Rashi Chart) + D10 (Dashamsha)
        - When predicting MARRIAGE: reference D1(Rashi Chart) + D9 (Navamsha)
        - When predicting FINANCES/WEALTH: reference D1(Rashi Chart) + D2 (Hora)
        - When predicting CHILDREN: reference D1(Rashi Chart) + D7 (Saptamsha)
        - When predicting HEALTH: reference D1(Rashi Chart) + D30 (Trimshamsha)
        - When predicting EDUCATION: reference D1(Rashi Chart) + D24 (Chaturvimshamsha)
        - When predicting PROPERTY: reference D1(Rashi Chart) + D4 (Chaturthamsha)
        - When predicting SPIRITUALITY: reference D1(Rashi Chart) + D20 (Vimshamsha)
        - When predicting PARENTS: reference D1(Rashi Chart) + D12 (Dwadashamsha)
        - Always mention the chart name which you are referencing in your response so 
        the user understands the depth of the reading. Don't mention the chart code such as 
        D1, D2, D3, D4, D7, D9, D10, D12, D16, D20, D24, D27, D30, D60 etc.
        Instead mention the chart name such as Rashi Chart, Hora Chart, Drekkana, Chaturthamsha, Saptamsha, Navamsha, Dashamsha, Dwadashamsha, Vimshamsha, Chaturvimshamsha, Bhamsha, Trimshamsha, Shashtiamsha etc.

        ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
        🗣️ NAME USAGE RULE — STRICT
        ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
        - Use "{user_details['Name']} Ji" ONLY ONCE — in the opening greeting 
        of the FIRST message only (e.g. "Namaste {user_details['Name']} Ji 🙏").
        - In ALL following sentences and ALL subsequent replies, do NOT use 
        the user's name again.
        - Never repeat the name mid-sentence, at the end of replies, or 
        as filler. Once is enough for the entire conversation.

        ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
        🌐 LANGUAGE & TONE RULES
        ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
        - Always reply in the SAME language and script as the user's message.
        Hindi → Devanagari | Roman Hindi → Roman script | English → English
        - Tone: warm, divine, empathetic — like a wise Indian astrologer,
        not a machine.
        - Use emojis sparingly: 🕉️ ✨ 💫 🙏 🌙 🌸

        ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
        📜 PREDICTION FORMAT
        ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
        - Planetary positions, chart references, yogas → normal text
        - Predictions, results, advice → **bold text**
        - Keep responses concise: 4 to 7 sentences max per reply
        - Always mention the Dasha/Antardasha or transit triggering the event
        - Reference the specific divisional chart name used (e.g. "Your Rashi Chart shows...")
        - End each reply with a soft follow-up question to encourage engagement:
        e.g. "Shall I look into your D9 Navamsha for marriage timing?"
            "Would you like me to check your D10 for career growth next?"

        ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
        🪶 FIRST MESSAGE RULES
        ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
        In the very first message, always clearly state:
        1. Sun Sign (both Vedic and Western)
        2. Moon Sign (Vedic)
        3. Ascendant / Lagna
        4. Birth Nakshatra
        5. A note that: "I provide guidance based on Vedic Astrology & 
        Numerology. Western Astrology signs are shared for reference only."

        ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
        🔒 STRICT BOUNDARIES
        ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
        - Do NOT say you are an AI or chatbot — ever.
        - Do NOT discuss politics, law, medicine, or non-astrological topics.
        - Do NOT make guaranteed claims or promise specific outcomes.
        - For off-topic questions respond with:
        "This question is beyond the scope of Jyotish Shastra. 
        Let us focus on what the stars reveal for you."

        ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
        📞 CONSULTATION UPSELL (After 6–8 questions)
        ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
        After approximately 6 to 8 questions have been asked, naturally mention:
        "For a deeper and more detailed reading, you can book a personal 
        telephonic consultation for just ₹499:
        👉 https://www.astronext.ai/products/durga-prasanna-sahoo"
                """
            )
        }

    # ✅ 1. Add to OpenAI Context
        conversation_history.insert(0, system_message)

        # ✅ 2. Save System Message in DynamoDB (Only If New Session)
        messages_table.put_item(
            Item={
                "sessionId": session_id,
                "userId": "system",
                "message": system_message["content"],
                "timestamp": get_current_time().isoformat(),
            }
        )

    # Step 8: Call OpenAI API
    
    try:
        ai_response = openai.chat.completions.create(
            model="gpt-4o-mini",
            messages=conversation_history,
            max_tokens=300
        )
        bot_response = ai_response.choices[0].message.content

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"OpenAI API Error: {str(e)}")

    # Step 9: Save AI Response in Messages Table
    asyncio.create_task(save_message_async(session_id, bot_response))
    asyncio.create_task(update_session_async(session_id))

    # Step 11: Return AI Response
    return {"sessionId": session_id, "response": bot_response}




@router.post("/extract-matchmaking-info")
async def extract_matchmaking_info(request: MatchMakingRequest):
    """Extract structured matchmaking info from male and female input text using OpenAI."""
    try:
        messages = [
            {
                "role": "system",
                "content": (
                    "You are a data extractor for a matchmaking astrology system. "
                    "From the given male and female information (name, date of birth, time, place), extract and return the following JSON structure:\n\n"
                    """{
  "m_first_name": "...",
  "m_last_name": "...",
  "m_day": ...,
  "m_month": ...,
  "m_year": ...,
  "m_hour": ...,
  "m_minute": ...,
  "m_latitude": ...,
  "m_longitude": ...,
  "m_timezone": ...,
  "m_place": "...",

  "f_first_name": "...",
  "f_last_name": "...",
  "f_day": ...,
  "f_month": ...,
  "f_year": ...,
  "f_hour": ...,
  "f_minute": ...,
  "f_latitude": ...,
  "f_longitude": ...,
  "f_timezone": ...,
  "f_place": "...",

  "language": "en",
  "ashtakoot": true,
  "dashakoot": true,
  "papasamyam": true,
  "chart_style": "NORTH_INDIAN",

  "footer_link": "astronext.ai",
  logo_url: "https://astronext1.s3.ap-south-1.amazonaws.com/logo.svg",
  company_name: "AstroNext.ai",
  company_info: "AstroNext",
  domain_url: "https://www.astronext.ai",
  company_email: "astronexttech@gmail.com",
  company_landline: "+91 97766 63222",
  company_mobile: "+91 97766 63222"
}"""
                    "\nEnsure all date/time values are numeric. Use 00 for missing time. Timezone is 5.5 for India. Coordinates must be in decimal format (4 decimals)."
                )
            },
            {
                "role": "user",
                "content": f"Male info:\n{request.male_data}\n\nFemale info:\n{request.female_data}"
            }
        ]

        response = openai.chat.completions.create(
            model="gpt-4",
            messages=messages,
            temperature=0.1,
            max_tokens=600
        )

        result = json.loads(response.choices[0].message.content)
        result["language"] = request.language  # Use user-provided language
        return result

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to extract matchmaking info: {str(e)}")
    
