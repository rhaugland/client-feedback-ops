import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getSelectedProject } from '@/lib/project';

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return new NextResponse('Unauthorized', { status: 401 });

  const membership = await getSelectedProject(session.userId);
  if (!membership) return new NextResponse('No project', { status: 404 });

  const project = membership.project;
  const origin = req.nextUrl.origin;

  // Read customization from query params (set by iframe src)
  const params = req.nextUrl.searchParams;
  const shape = params.get('shape') || (project as any).widgetShape || 'pill';
  const accent = params.get('accent') || ((project as any).widgetColors as any)?.accent || '#f05324';
  const bg = params.get('bg') || ((project as any).widgetColors as any)?.bg || '#ffffff';
  const text = params.get('text') || ((project as any).widgetColors as any)?.text || '#1a1a1a';

  const feedbackEnabled = params.get('feedback') !== 'false';
  const supportEnabled = params.get('support') !== 'false';
  const onboardingEnabled = params.get('onboarding') === 'true';
  const clientEnabled = params.get('client') === 'true';
  const radius = shape === 'coin' ? '50%' : shape === 'square' ? '10px' : '20px';

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Widget Preview — ${project.name}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600&display=swap');
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: 'DM Sans', system-ui, sans-serif;
      background: #f8f8f6;
      color: #131520;
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 40px 20px;
    }
    .mock-site {
      width: 100%;
      max-width: 600px;
      background: #fff;
      border-radius: 12px;
      box-shadow: 0 2px 20px rgba(0,0,0,0.06);
      overflow: hidden;
    }
    .mock-nav {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 14px 24px;
      border-bottom: 1px solid #eee;
    }
    .mock-nav-brand { font-weight: 600; font-size: 15px; }
    .mock-nav-links { display: flex; gap: 16px; }
    .mock-nav-links span { font-size: 13px; color: #888; }
    .mock-hero {
      padding: 48px 24px;
      text-align: center;
    }
    .mock-hero h1 { font-size: 22px; font-weight: 600; margin-bottom: 8px; }
    .mock-hero p { font-size: 14px; color: #888; line-height: 1.6; max-width: 400px; margin: 0 auto; }
    .mock-cards {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
      padding: 0 24px 32px;
    }
    .mock-card {
      background: #f8f8f6;
      border-radius: 8px;
      padding: 20px 16px;
      text-align: center;
    }
    .mock-card-num { font-size: 24px; font-weight: 600; color: ${accent}; }
    .mock-card-label { font-size: 11px; color: #888; margin-top: 4px; text-transform: uppercase; letter-spacing: 0.5px; }
    .hint {
      text-align: center;
      margin-top: 32px;
      font-size: 13px;
      color: #888;
      animation: pulse 2s ease-in-out infinite;
    }
    @keyframes pulse { 0%,100%{opacity:0.5} 50%{opacity:1} }
  </style>
</head>
<body>
  <div class="mock-site">
    <div class="mock-nav">
      <span class="mock-nav-brand">Your App</span>
      <div class="mock-nav-links">
        <span>Dashboard</span>
        <span>Settings</span>
        <span>Account</span>
      </div>
    </div>
    <div class="mock-hero">
      <h1>Welcome back</h1>
      <p>This is a preview of what your users see. Click the trigger button to try the widget.</p>
    </div>
    <div class="mock-cards">
      <div class="mock-card">
        <div class="mock-card-num">1,284</div>
        <div class="mock-card-label">Users</div>
      </div>
      <div class="mock-card">
        <div class="mock-card-num">$42.5k</div>
        <div class="mock-card-label">Revenue</div>
      </div>
      <div class="mock-card">
        <div class="mock-card-num">98.2%</div>
        <div class="mock-card-label">Uptime</div>
      </div>
      <div class="mock-card">
        <div class="mock-card-num">4.8</div>
        <div class="mock-card-label">Rating</div>
      </div>
    </div>
  </div>
  <p class="hint">Click the button in the bottom-right to open the feedback widget</p>
  <script src="${origin}/v1/widget.js"></script>
  <script>
    Isotropic.init({
      key: "${project.apiKeyPublic}",
      apiUrl: "${origin}",
      theme: {
        accentColor: "${accent}",
        backgroundColor: "${bg}",
        textColor: "${text}",
        radius: "${radius}"
      },
      triggerShape: "${shape}",
      modes: { feedback: ${feedbackEnabled}, support: ${supportEnabled}, onboarding: ${onboardingEnabled}, client: ${clientEnabled} }
    });
  </script>
</body>
</html>`;

  return new NextResponse(html, {
    headers: { 'Content-Type': 'text/html' },
  });
}
