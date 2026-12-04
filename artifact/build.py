"""Bundle the Next.js app into one self-contained HTML page for previewing on a phone.

Run from the project root:  python3 artifact/build.py
Output: artifact/build/index.html
"""
import os
import re
import subprocess

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ART = os.path.join(ROOT, "artifact")
OUT = os.path.join(ART, "build")
os.makedirs(OUT, exist_ok=True)


def run(cmd):
    subprocess.run(cmd, cwd=ROOT, check=True, shell=True)


# 1. Fonts: keep the Latin, Latin Extended and Vietnamese subsets only.
keep = ("-latin-wght-normal", "-latin-ext-wght-normal", "-vietnamese-wght-normal")
font_css = []
for family in ("nunito", "inter"):
    src = open(os.path.join(ROOT, f"node_modules/@fontsource-variable/{family}/index.css")).read()
    for comment, block in re.findall(r"/\* ([^*]+) \*/\s*(@font-face \{[^}]+\})", src):
        if comment.endswith(keep):
            font_css.append(block.replace("url(./files/", f"url(../node_modules/@fontsource-variable/{family}/files/"))
open(os.path.join(ART, "fonts.css"), "w").write("\n".join(font_css))

# 2. Tailwind CSS from the app's own globals.css and source files.
run("npx @tailwindcss/cli -i src/app/globals.css -o artifact/build/tw.css --minify")

# 3. One CSS file with the fonts inlined.
open(os.path.join(ART, "style.css"), "w").write('@import "./fonts.css";\n@import "./build/tw.css";\n')
run("npx esbuild artifact/style.css --bundle --minify --loader:.woff2=dataurl --outfile=artifact/build/app.css --log-level=warning")

# 4. One JS file: the whole app with Next.js routing swapped for the in-memory router.
run(
    "npx esbuild artifact/main.tsx --bundle --minify --format=iife --platform=browser --target=es2020 "
    "--jsx=automatic --define:process.env.NODE_ENV='\"production\"' "
    "--alias:next/link=./artifact/shims/link.tsx --alias:next/navigation=./artifact/shims/navigation.ts "
    "--outfile=artifact/build/app.js --log-level=error"
)

css = open(os.path.join(OUT, "app.css")).read().replace("</style", "<\\/style")
js = open(os.path.join(OUT, "app.js")).read().replace("</script", "<\\/script")

splash = (
    '<div class="grid min-h-screen place-items-center"><div class="flex flex-col items-center gap-4">'
    '<svg viewBox="0 0 40 40" width="56" height="56" aria-hidden="true"><rect width="40" height="40" rx="12" fill="#5b3ff5"/>'
    '<rect x="7" y="7" width="12" height="12" rx="3.5" fill="#fff"/><rect x="21" y="7" width="12" height="12" rx="3.5" fill="#fcd34d"/>'
    '<rect x="7" y="21" width="12" height="12" rx="3.5" fill="#ff8a7a"/><rect x="21" y="21" width="12" height="12" rx="3.5" fill="#34d399"/></svg>'
    '<p class="font-display text-lg font-extrabold text-ink-soft">Loading Game Day…</p></div></div>'
)

html = f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#5b3ff5">
<title>Game Day</title>
<style>{css}</style>
</head>
<body>
<div id="root">{splash}</div>
<script>{js}</script>
</body>
</html>
"""
open(os.path.join(OUT, "index.html"), "w").write(html)
print(f"index.html {len(html) / 1024:.0f} KB (css {len(css) / 1024:.0f} KB, js {len(js) / 1024:.0f} KB)")
