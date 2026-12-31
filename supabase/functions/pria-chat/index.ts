// Optional PRia AI mode. Premium only. Falls back by returning { fallback: true }
// when no API key is set. The curated FAQ in the app remains the offline path.
// Secrets: PRIA_AI_API_KEY, optional PRIA_AI_BASE_URL, PRIA_AI_MODEL

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const DISCLAIMER =
  "We don't provide legal advice, we just make groups so people can share their updates.";

const SYSTEM = `You are PRia, a friendly helper inside the Canada Chat app.
${DISCLAIMER}
Never invent immigration facts, processing times, or eligibility rules.
If you are unsure, say so and link to https://www.canada.ca/en/immigration-refugees-citizenship.html
Explain app features and keep answers short.`;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: cors() });
  }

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
  const { data: premium } = await admin.rpc('is_user_premium', { p_user_id: user.id });
  if (!premium) return json({ error: 'premium_required' }, 403);

  const apiKey = Deno.env.get('PRIA_AI_API_KEY') ?? '';
  if (!apiKey) return json({ fallback: true, disclaimer: DISCLAIMER });

  const body = await req.json();
  const question = String(body.question ?? '').slice(0, 1000);
  const language = String(body.language ?? 'en');
  const base = (Deno.env.get('PRIA_AI_BASE_URL') ?? 'https://api.openai.com/v1').replace(/\/$/, '');
  const model = Deno.env.get('PRIA_AI_MODEL') ?? 'gpt-4o-mini';

  const ai = await fetch(`${base}/chat/completions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      temperature: 0.2,
      messages: [
        { role: 'system', content: `${SYSTEM}\nReply in language code: ${language}.` },
        { role: 'user', content: question },
      ],
    }),
  });

  if (!ai.ok) return json({ fallback: true, disclaimer: DISCLAIMER });
  const payload = await ai.json();
  const answer = payload.choices?.[0]?.message?.content ?? '';
  return json({ answer, disclaimer: DISCLAIMER, fallback: !answer });
});

function cors() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, content-type',
  };
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors(), 'Content-Type': 'application/json' },
  });
}
