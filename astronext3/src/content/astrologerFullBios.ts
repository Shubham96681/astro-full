/** Full About copy for real astrologers (keyed by slug without UUID suffix). */

function slugKey(slug: string): string {
  const parts = slug.split('-');
  if (parts.length > 1 && /^[a-f0-9]{8}$/i.test(parts[parts.length - 1]!)) {
    return parts.slice(0, -1).join('-');
  }
  return slug;
}

export const ASTROLOGER_FULL_BIOS: Record<string, string> = {
  'dr-sribatsha-khadiratna': `Dr. Sribatsha Khadiratna, PhD (Astrology & Maha Vastu)

With over a decade of dedicated service, Dr. Sribatsha Khadiratna stands tall as a celebrated astrologer and Vastu expert. A holder of an Awadee Doctorate, he brings both academic rigor and spiritual insight to his practice, grounded in years of study and experience.

10 Years of Insightful Practice
For more than ten years, Dr. Khadiratna has provided precise horoscope readings, personalized remedies, and effective life guidance. His deep grasp of planetary dynamics helps clients navigate critical life areas like career paths, relationships, financial choices, and health concerns.

5,000+ Vastu Consultations
A superstar in Vastu Shastra, he has completed over 5,000 site analyses—spanning residences, workplaces, and commercial setups. Each consultation merges age-old principles with practical modern solutions, optimizing energy flow and bringing safety, serenity, and success to inhabitants.

Maha Vastu Award Recipient
Recognized with the prestigious "Maha Vastu Award," Dr. Khadiratna's expertise has earned widespread acclaim. This honor highlights his innovative remedies and transformative results in Vastu consulting, setting him apart as a top influencer in his field.

Biraja Panchanga & Ganana Kara Specialist
Dr. Khadiratna is deeply versed in the Bijara Panjika (traditional almanac) and Panchanga Ganana (five-limb time reckoning), expertly calculating Tithi, Nakshatra, Yoga, Karana, and Vara. This allows for highly precise Muhurta (auspicious timing) selection for personal milestones, ceremonies, and important events.

Holistic & Personalized Approach
His approach combines empathy with precision. Clients benefit from a comprehensive suite of services: astrological readings, Vastu audits, almanac-based timing, and bespoke spiritual remedies. Every session offers clarity, balance, and purpose, led by intuition plus scholarly depth.

Impact & Vision
Dr. Khadiratna has changed countless lives—enhancing harmony in relationships, boosting career progress, and fostering spiritual growth. His vision is to reconnect modern individuals with ancient Vedic wisdom, empowering them through cosmic alignment.

For accurate readings, tailored Vastu design, or auspicious planning based on Bijara Panchanga and 16 Zone Vastu Grid, Dr. Sribatsha Khadiratna is the trusted guide, celebrated for wisdom, dedication, and transformative expertise.`,

  'shribastha-khadiratna': `Dr. Sribatsha Khadiratna, PhD (Astrology & Maha Vastu)

With over a decade of dedicated service, Dr. Sribatsha Khadiratna stands tall as a celebrated astrologer and Vastu expert. A holder of an Awadee Doctorate, he brings both academic rigor and spiritual insight to his practice, grounded in years of study and experience.

10 Years of Insightful Practice
For more than ten years, Dr. Khadiratna has provided precise horoscope readings, personalized remedies, and effective life guidance. His deep grasp of planetary dynamics helps clients navigate critical life areas like career paths, relationships, financial choices, and health concerns.

5,000+ Vastu Consultations
A superstar in Vastu Shastra, he has completed over 5,000 site analyses—spanning residences, workplaces, and commercial setups. Each consultation merges age-old principles with practical modern solutions, optimizing energy flow and bringing safety, serenity, and success to inhabitants.

Holistic & Personalized Approach
His approach combines empathy with precision. Clients benefit from astrological readings, Vastu audits, almanac-based timing, and bespoke spiritual remedies. Every session offers clarity, balance, and purpose.`,

  'durga-shankar': `Pandit Durga Prasanna Sahoo is a renowned astrologer with over 10+ years of professional experience in Vedic Astrology and modern astrological applications specialising in Marriage, Relationship & Career Issues.

He has guided more than 1,00,000+ clients worldwide, earning deep trust and long-term relationships with his followers.

His clientele includes film actors, politicians, entrepreneurs, and NRIs who regularly seek his personalised guidance.

Known for his highly accurate predictions, Pandit Sahoo combines traditional Vedic methods with data-backed astrological insights.

His consultations are deeply personalised, focusing on clarity, solutions, and real-life application rather than generic advice.

Clients often praise his ability to provide precise timelines for key life events such as marriage, career shifts, and financial growth.

Over the years, he has developed a reputation for offering ethical, confidential, and transparent consultations.

Pandit Sahoo's guidance has helped many overcome major relationship, health, and professional challenges with practical astrological remedies.

His predictive accuracy and compassionate approach have made him a preferred astrologer for premium clients globally.

As part of AstroNext, he continues to bring authentic, modern, and accessible astrology to individuals seeking meaningful life direction.`,

  'alka-shukla': `Alka Shukla is a highly experienced Tarot Reader and Vedic Astrology expert with over 8 years of dedicated practice. She specializes in understanding and resolving love and relationship challenges with deep insight and accuracy.

Her readings go beyond simple predictions—she offers practical guidance, spiritual healing, and actionable solutions to help clients move forward with clarity and confidence. Known for her honest and straightforward approach, Alka believes in "no sugar coating," delivering the truth with compassion so clients can make strong, informed life decisions.

If you are seeking clarity in relationships, emotional balance, and meaningful direction in life, Alka Shukla serves as a trusted and insightful guide.`,

  'nidhi-dwivedi': `Nidhi is an intuitive astrologer and tarot reader dedicated to helping individuals uncover their true path through the wisdom of the cosmos. With years of experience and a deep understanding of spiritual sciences, she offers accurate insights, meaningful guidance, and transformative clarity across life's most important areas.

Specializing in love, relationships, career direction, and life decisions, Nidhi combines astrology and tarot to provide well-rounded, insightful consultations. Her readings go beyond surface-level predictions—focusing on clarity, emotional healing, and practical direction that empowers clients to move forward with confidence.

Known for her intuitive depth and compassionate approach, she creates a supportive and non-judgmental space where clients can explore their concerns openly. Her guidance is rooted in both spiritual wisdom and real-life applicability, ensuring that every session delivers not just answers, but actionable solutions.`,

  'pramod-sharma': `Pramod Sharma is a renowned astrologer from Jaipur, Rajasthan, with over 15 years of professional experience in the field of Vedic Astrology, Vastu, and Numerology. A dedicated student and researcher of ancient Indian astrological sciences, he holds both a Bachelor's (Shastri) and Master's degree in Astrology.

He specializes in Rashi and Nakshatra analysis, along with expertise in horoscope reading, detailed analysis, and matchmaking. Pramod Sharma is known for blending traditional Vedic knowledge with modern insights, helping individuals navigate today's fast-paced lifestyle and guiding them toward meaningful transformation.

His approach focuses on providing simple, practical, and highly effective remedies that are easy to follow and deliver optimal results. With a strong foundation in Vedic Astrology, Vastu principles, and Numerology, he offers holistic guidance tailored to each individual's life path.

He provides expert consultation on a wide range of life areas, including health, wealth, love life, relationships, career, finance, education, stock market astrology, accidents, and other day-to-day challenges.

With a deep understanding of both classical wisdom and modern needs, Pramod Sharma helps individuals gain clarity, make confident decisions, and bring balance and positivity into their lives.`,

  'shrikant': `Shrikant Krushnaa Dhabadgaonkar is an experienced KP Astrologer, Numerologist, and Ramal practitioner, known for delivering precise and insightful guidance through predictive sciences. Alongside his spiritual practice, he is an accomplished Kathak dancer, BPA Gold Medalist, choreographer, and dedicated dance teacher specializing in Kathak and folk dance.

With years of dedicated study and practice, he has guided numerous individuals through KP Astrology, Prashna Kundli analysis, Tarot readings, and numerology—helping them gain clarity, make informed decisions, and navigate life's challenges with confidence.

His consultations are valued for their accuracy, clarity, and depth, offering practical insights into career, relationships, health, and personal growth. Shrikant's unique approach blends traditional astrological wisdom with a modern perspective, often drawing from the rhythm and balance of dance to explain life's patterns and energies.

Known for his compassionate and grounded guidance, he provides a holistic path forward rooted in intuition, structured analysis, and spiritual understanding.

Fluent in Marathi, Hindi, and English, Shrikant connects with a diverse range of clients, offering personalized consultations with authenticity, clarity, and dedication.`,

  'shubhra-narang': `Shubhra is an experienced life guide and intuitive counselor, offering compassionate and holistic guidance backed by over 17 years of expertise in Tarot, along with in-depth knowledge of Astrology, Nadi, Vastu, and NLP.

Her sessions are known for their warmth, comfort, and emotional support—creating a safe space where clients can openly share their concerns without judgment. Rather than focusing solely on predictions, Shubhra emphasizes clarity, practical solutions, and simple remedies that lead to meaningful and lasting transformation.

She specializes in guiding individuals through relationships, career decisions, emotional well-being, and personal growth, helping them gain confidence and balance in their lives.

Blending intuitive insight with practical wisdom, Shubhra simplifies complex spiritual concepts into clear, actionable guidance that can be easily applied in everyday life.

Her mission is to empower individuals with clarity, support them with genuine understanding, and guide them toward a more positive, confident, and purpose-driven future.`,

  'tarot-shourya': `Tarot Shourya is a professional tarot reader and intuitive advisor, offering accurate and insightful tarot consultations since 2020. Originally from Kolkata, India, and now based in Canada, she brings a global perspective to her practice, serving clients across Canada, UAE, Australia, and beyond.

She specializes in love and relationship readings, career guidance, and financial clarity—working with individuals who seek honest, results-driven insights for important life decisions.

Known for her precision, depth, and straightforward approach, Tarot Shourya delivers clear, practical guidance without sugarcoating. Her readings are designed to provide clarity, direction, and confidence, helping clients make informed choices in their personal and professional lives.

With a growing international clientele, she offers a premium online tarot experience focused on accuracy, discretion, and meaningful results.

Clients leave her sessions feeling empowered, clear-minded, and aligned with their next steps.`,

  'kriti-joshi': `Kriti Joshi is a highly experienced and trusted astrologer with over 8 years of professional expertise in the field of astrology. She has successfully guided more than 10,000 clients, helping them gain clarity, confidence, and direction in life through accurate and insightful predictions. She completed her professional astrology training from Astrolok and continues to engage in ongoing research to further enhance her knowledge and prediction accuracy.

She specializes in Vedic Astrology and provides detailed life predictions based on a person's Janam Kundli, created using precise birth details. Her readings offer deep insights into past, present, and future, helping individuals understand their life path more clearly. Along with Vedic astrology, she is skilled in Prashna Kundli (Horary Astrology), Tarot Reading, and KP Astrology, allowing her to combine multiple techniques to deliver highly accurate and well-rounded guidance.

Over the years, Kriti has analyzed thousands of charts and built a strong reputation for her practical, honest, and solution-oriented approach. Her consultations focus not only on predictions but also on providing actionable advice and remedies to help clients make better decisions in areas like career, relationships, finance, and personal growth.

She communicates fluently in Hindi, English, and Gujarati, making her accessible to a wide range of clients. Originally from Jagdalpur, Chhattisgarh, she brings a grounded and compassionate perspective to her practice.

Kriti's goal is to empower individuals with clarity and confidence so they can move forward in life with the right guidance and a positive mindset.`,

  'satya-swarup': `Sathya Swarup Panda is an experienced astrologer who has been giving astrological consultancy to customers and clients since last 5 years. He has served more than 3000 plus clients over last five years.

He is an expert in the area of Vedic Astrology. In addition to it, Sathya Swarup Panda is also proficient in Numerology and Vastu. Over 5 years he has been giving suggestions and solutions to clients and customers in the area of Love, Marriage, Health, Wealth, Education & Career.

He is a well grounded astrologer & Vastu Consultant with his accurate Solution for his client. His professional approach makes him very reliable among Customers.

Educational Qualification

He has done his Bachelor in Economics and Diploma in Business Management. He has also done Certification on Financial Planning.

Key Strengths

Analysis of Horoscopes with Vedic Astrology.

Vastu Remedies without demolition.`,

  'pravaat': `Pravat Kumar Kar is a seasoned Krishnamurti Paddhati (KP) Astrologer with over 5 years of professional experience, renowned for delivering precise, logical, and result-oriented astrological guidance. His deep-rooted expertise in the KP System—a scientific and highly accurate approach to astrology—has made him a trusted name among those seeking clarity and practical solutions to life's challenges.

What sets Pravat apart is his analytical mindset and commitment to offering evidence-based predictions, a hallmark of the KP system. Whether it's career decisions, marriage timing, financial planning, or resolving ongoing life issues, his readings are grounded in precision and structured analysis rather than vague generalizations.

In addition to KP Astrology, Pravat Kumar Kar is also proficient in Numerology and serves as a skilled Remedial Analyst, offering effective and personalized remedies based on planetary afflictions and numerical imbalances. His holistic approach ensures not just diagnosis of the problem, but also a clear, actionable path toward resolution and growth.

Clients appreciate his honest guidance, logical explanations, and the genuine intent to empower rather than merely predict. His consultations are ideal for individuals who value accuracy, clarity, and a methodical approach to astrology and numerological insights.

If you're seeking a knowledgeable, trustworthy, and logic-driven astrologer who blends the best of KP Astrology, Numerology, and Remedial Science, Pravat Kumar Kar is the name you can rely on.`,

  'khushbu-singh': `My name is Khushboo Singh. I am a well-known Vedic astrologer based in Ayodhya, with over 7 years of dedicated experience in the field of astrology and spiritual guidance.

I specialize in providing accurate astrological consultations, horoscope analysis, Kundli matching, career guidance, marriage predictions, and remedies based on ancient Vedic principles. Known for my insightful interpretations and compassionate approach, I have helped numerous individuals gain clarity and confidence in important life decisions.

My deep understanding of planetary influences, combined with practical and personalized solutions, has earned the trust of many clients from various backgrounds. Committed to preserving the wisdom of Vedic astrology, I continue to guide people toward positive growth, harmony, success, and spiritual well-being.

Areas of guidance include Vedic Astrology, Kundli Matching, Marriage & Relationship, Career Guidance, Business Guidance, Finance & Wealth, Health Astrology, and Education Guidance.`,
};

export function fullBioForSlug(slug: string): string | undefined {
  const key = slugKey(slug);
  return ASTROLOGER_FULL_BIOS[key] ?? ASTROLOGER_FULL_BIOS[slug];
}

export function bioToParagraphs(bio: string): string[] {
  const trimmed = bio.trim();
  if (!trimmed) return [];
  if (trimmed.includes('\n\n')) {
    return trimmed.split(/\n\n+/).map((p) => p.trim()).filter(Boolean);
  }
  if (trimmed.includes('\n')) {
    return trimmed.split(/\n+/).map((p) => p.trim()).filter(Boolean);
  }
  return [trimmed];
}
