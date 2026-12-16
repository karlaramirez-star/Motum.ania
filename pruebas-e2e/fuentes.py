import os
import os as _os
F=_os.environ.get('MOTUM_FUENTES', '/home/claude/tools/node_modules/@fontsource/')
CSS=''
for fam,dirn in [('Poppins','poppins'),('Inter','inter')]:
    for w in (300,400,500,600,700):
        f=f'{F}{dirn}/files/{dirn}-latin-{w}-normal.woff2'
        if os.path.exists(f):
            CSS+=f"@font-face{{font-family:'{fam}';font-style:normal;font-weight:{w};font-display:swap;src:url(https://fonts.local/{dirn}/{w}.woff2) format('woff2');}}\n"
async def rutas(ctx):
    # Fuentes locales opcionales (entornos sin acceso a Google Fonts). Sin ellas, se usa la red.
    if not CSS:
        return
    async def gcss(route):
        await route.fulfill(status=200, content_type='text/css', body=CSS)
    async def gfont(route):
        url=route.request.url; parts=url.split('/'); dirn=parts[-2]; w=parts[-1].split('.')[0]
        path=f'{F}{dirn}/files/{dirn}-latin-{w}-normal.woff2'
        await route.fulfill(status=200, content_type='font/woff2', body=open(path,'rb').read(), headers={'Access-Control-Allow-Origin':'*'})
    await ctx.route('https://fonts.googleapis.com/**', gcss)
    await ctx.route('https://fonts.local/**', gfont)
    await ctx.route('https://accounts.google.com/**', lambda r: r.abort())
