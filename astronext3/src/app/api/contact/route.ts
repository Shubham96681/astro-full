import { NextResponse } from 'next/server';

import nodemailer from 'nodemailer';

import { SUPPORT_EMAIL } from '@/content/siteCopy';



type ContactBody = {

  email?: string;

  query?: string;

};



function isValidEmail(value: string): boolean {

  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

}



async function sendViaResend(userEmail: string, query: string): Promise<boolean> {

  const apiKey = process.env.RESEND_API_KEY?.trim();

  if (!apiKey) return false;



  const from = process.env.CONTACT_FROM_EMAIL?.trim() || 'AstroNext <onboarding@resend.dev>';

  const res = await fetch('https://api.resend.com/emails', {

    method: 'POST',

    headers: {

      Authorization: `Bearer ${apiKey}`,

      'Content-Type': 'application/json',

    },

    body: JSON.stringify({

      from,

      to: [SUPPORT_EMAIL],

      reply_to: userEmail,

      subject: `AstroNext website enquiry from ${userEmail}`,

      text: `From: ${userEmail}\n\n${query}`,

    }),

  });



  if (!res.ok) {

    console.error('[contact] Resend failed:', res.status, await res.text().catch(() => ''));

    return false;

  }



  return true;

}



async function sendViaGmail(userEmail: string, query: string): Promise<boolean> {

  const gmailUser = process.env.GMAIL_USER?.trim();

  const gmailAppPassword = process.env.GMAIL_APP_PASSWORD?.trim();

  if (!gmailUser || !gmailAppPassword) return false;



  const transport = nodemailer.createTransport({

    service: 'gmail',

    auth: {

      user: gmailUser,

      pass: gmailAppPassword,

    },

  });



  try {

    await transport.sendMail({

      from: `AstroNext <${gmailUser}>`,

      to: SUPPORT_EMAIL,

      replyTo: userEmail,

      subject: `AstroNext website enquiry from ${userEmail}`,

      text: `From: ${userEmail}\n\n${query}`,

      html: `<p><strong>From:</strong> ${userEmail}</p><p>${query.replace(/\n/g, '<br>')}</p>`,

    });

    return true;

  } catch (err) {

    console.error('[contact] Gmail SMTP failed:', err);

    return false;

  }

}



/** Footer contact form — delivers enquiries to SUPPORT_EMAIL */

export async function POST(request: Request) {

  let body: ContactBody;

  try {

    body = (await request.json()) as ContactBody;

  } catch {

    return NextResponse.json({ detail: 'Invalid request body' }, { status: 400 });

  }



  const email = String(body.email ?? '').trim();

  const query = String(body.query ?? '').trim();



  if (!email || !query) {

    return NextResponse.json({ detail: 'Email and query are required' }, { status: 400 });

  }



  if (!isValidEmail(email)) {

    return NextResponse.json({ detail: 'Please enter a valid email address' }, { status: 400 });

  }



  if (query.length > 4000) {

    return NextResponse.json({ detail: 'Query is too long' }, { status: 400 });

  }



  try {

    const sent = (await sendViaResend(email, query)) || (await sendViaGmail(email, query));



    if (!sent) {

      return NextResponse.json(

        {

          detail: 'Email service is not configured on the server.',

          code: 'NOT_CONFIGURED',

        },

        { status: 502 },

      );

    }



    return NextResponse.json({ ok: true });

  } catch (err) {

    console.error('[contact] delivery failed:', err);

    return NextResponse.json(

      { detail: `Could not send your message. Please email us at ${SUPPORT_EMAIL}.` },

      { status: 502 },

    );

  }

}


