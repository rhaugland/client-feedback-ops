import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return new NextResponse('Unauthorized', { status: 401 });

  const params = req.nextUrl.searchParams;
  const key = params.get('key') || '';
  const accent = params.get('accent') || '#f05324';
  const origin = req.nextUrl.origin;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Client Portal Preview</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600&display=swap');
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: 'DM Sans', system-ui, sans-serif;
      background: #fff;
      color: #1a1a1a;
      padding: 0;
    }
  </style>
</head>
<body>
  <div id="portal"></div>
  <script src="${origin}/v1/widget.js"></script>
  <script>
    (function() {
      var cfg = {
        key: "${key}",
        apiUrl: "${origin}",
        theme: {
          accentColor: "${accent}",
          backgroundColor: "#ffffff",
          textColor: "#1a1a1a"
        }
      };

      // Wait for Isotropic to be available, then render the client portal directly
      function tryRender() {
        if (window.Isotropic && window.Isotropic._renderClientPortal) {
          window.Isotropic._renderClientPortal(document.getElementById('portal'), cfg);
        } else {
          setTimeout(tryRender, 100);
        }
      }
      tryRender();
    })();
  </script>
</body>
</html>`;

  return new NextResponse(html, {
    headers: { 'Content-Type': 'text/html' },
  });
}
