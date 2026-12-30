// Optional PRia AI mode. Premium only. Falls back when no key is set.
// Secrets: PRIA_AI_API_KEY or OPENAI_API_KEY, optional PRIA_AI_BASE_URL, PRIA_AI_MODEL

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const DISCLAIMER = "We don't provide legal advice, we just make groups so people can share their updates.";

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

  const authHeader = req.headers.get('Authorization') ?? '';
  const supabaseUser = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_ANON_KEY') ?? '',
    { global: { headers: { Authorization: authHeader } } }
  );
  const { data: userData } = await supabaseUser.auth.getUser();
  const user = userData.user;
  if (!user) return json({ error: 'unauthorized' }, 401);

  const admin = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  );
  const { data: premium } = await admin.rpc('is_user_premium', { uid: user.id });
  if (!premium) return json({ error: 'premium_required', fallback: true }, 403);

  const apiKey = Deno.env.get('PRIA_AI_API_KEY') || Deno.env.get('OPENAI_API_KEY') || '';
  if (!apiKey) return json({ fallback: true, reason: 'no_api_key' });

  const body = await req.json();
  const question = String(body.question ?? '').slice(0, 1000);
  const language = String(body.language ?? 'en');
  const faqContext = String(body.faq_context ?? '').slice(0, 8000);
  if (!question) return json({ error: 'missing_question' }, 400);

  const base = (Deno.env.get('PRIA_AI_BASE_URL') || 'https://api.openai.com/v1').replace(/\/$/, '');
  const model = Deno.env.get('PRIA_AI_MODEL') || 'gpt-4o-mini';

  const completion = await fetch(`${base}/chat/completions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      temperature: 0.2,
      messages: [
        {
          role: 'system',
          content:
            `You are PRia, a friendly helper inside Canada Chat. Reply in language code ${language}. ` +
            `Always include this disclaimer: "${DISCLAIMER}" ` +
            `Do not invent immigration rules, processing times, or eligibility. ` +
            `If official information is needed, link to https://www.canada.ca. ` +
            `Use the curated FAQ context when it answers the question. FAQ:\n${faqContext}`,
        },
        { role: 'user', content: question },
      ],
    }),
  });

  if (!completion.ok) return json({ fallback: true, reason: 'ai_unavailable' });
  const payload = await completion.json();
  const answer = payload?.choices?.[0]?.message?.content ?? '';
  if (!answer) return json({ fallback: true, reason: 'empty_ai' });
  return json({ fallback: false, answer, disclaimer: DISCLAIMER });
});
