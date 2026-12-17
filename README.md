# Ideologi Brainrot — Multiplayer Quiz

Et komplet React/Vite-baseret multiplayer-quiz om liberalismen, socialismen og konservatismen.

## Teknologi
- React + Vite
- Supabase Database + Realtime
- GitHub Actions + GitHub Pages

## 1. Opret Supabase-database
1. Opret et projekt på https://supabase.com/dashboard.
2. Åbn **SQL Editor** i projektet.
3. Kør hele filen `supabase/schema.sql`.
4. Appen er allerede forbundet til det Supabase-projekt, der hører til dette repository, via en public publishable key. Hvis du opretter et andet Supabase-projekt, kan du ændre URL og publishable key via tandhjulet i appen. Værdierne gemmes lokalt i browseren.

Brug aldrig Supabase `service_role`-nøglen i browseren.

## 3. Lokal udvikling
```bash
npm install
npm run dev
```

## 4. GitHub Pages
1. Gå til repository **Settings → Pages**.
2. Under **Build and deployment** vælges **GitHub Actions**. Dette trin skal udføres manuelt første gang.
3. Push til `main`. Workflowet bygger og udgiver automatisk appen.
4. Appens adresse bliver `https://toppenberggn.github.io/mit-multiplayer-spil/`.

## Sådan spiller I
- Værten opretter et spilrum og viser den seks-tegns kode på storskærmen.
- Spillere åbner samme hjemmeside på mobilen, indtaster navn og kode.
- Værten starter spillet.
- Der er 20 sekunder pr. spørgsmål. Spillet går videre, når alle har svaret eller tiden løber ud.
- Rigtige svar giver 100 point. Efter 10 spørgsmål vises ranglisten.

## Sikkerhedsnote
Denne version er beregnet til undervisning og uformelle quizzer. RLS tillader offentlig læsning af spilstatus og spillerdata samt offentlig oprettelse af spilrum og spillere. Facit og korrekthedsflag er ikke tilgængelige via de offentlige visninger; svar bedømmes server-side via RPC. Værtsrettigheder er dog ikke autentificeret, og spiller-id kan ikke knyttes til en verificeret konto. En deltager med teknisk viden kan derfor manipulere spilstatus eller forsøge at indsende svar for andre. Brug Supabase Auth og strengere værts-/spillerpolitikker, hvis spillet skal bruges i en offentlig eller adversarial sammenhæng.