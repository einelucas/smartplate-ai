# SmartPlateAI — filme de lançamento
Produção isolada; nenhuma mudança nas telas da aplicação. Dados de demonstração somente em memória; sem Clerk, Neon, OpenAI ou informações de usuários. Os componentes HomeDashboard, WeeklyPlanMobile, ProgressOverview, ShoppingScreen, MobileBottomNav e gerador buildStorySvg são importados diretamente da árvore de código. Fonte da UI: Urbanist conforme main; títulos: Manrope quando instalada. 

## Render
Na raiz: npm ci (não executar npm run build, que aplica migrações). Em marketing/videos/smartplate-launch: npm install; npx playwright install chromium; python3 -m pip install pillow numpy; npm run export. Requer FFmpeg/ffprobe no PATH. Resultado em output/smartplate-launch.mp4; prévias em output/preview.jpg e output/frames. Capturas em assets/captures. O áudio é uma composição instrumental sintetizada original, sem samples de terceiros. 

As interações são demonstrativas e não executam operações de produção. Ajuste os dados em src/fixtures.ts e os textos/duração em scripts/render.py.