# Rhythm Donor Desk — Password, GitHub ও Preview setup TODO

এই তালিকাটি ধাপে ধাপে অনুসরণ করুন। কোনো ধাপ শেষ হলে `[ ]`-এর জায়গায় `[x]` দিন। এতে Supabase password/Auth, GitHub-এ source code রাখা, GitHub Pages-এ site প্রকাশ এবং Development Preview পরীক্ষা—সব আছে।

## এখনকার অবস্থা

- Supabase project: `oddypojquhkloaiakbqa`
- Donor table-এ CSV import ও count যাচাই করা হয়েছে: **১৩,৪৭২টি row**। কোনো row deduplicate বা clean করা হয়নি। এই guide অনুসরণ করতে CSV আবার import করবেন না।
- অনুমোদিত admin email: `rhythm.donorcaredpt@gmail.com` এবং `jisan.ahmed.official.2002@gmail.com`।
- App-এ email/password login, phone search, database-side filters, ১০-row pagination, phone/WhatsApp links এবং donor edit আছে।
- Manus Development Preview port `3000`-এ চলে।
- বর্তমান project repository হলো **Manus-managed repository**। এটি এখনো আপনার সাধারণ GitHub repository নয়।
- Auto-publish বন্ধ। কোনো site প্রকাশ করা হয়নি।
- Supabase Auth-এ admin account/password তৈরি, GitHub-এ deploy এবং live URL সেটআপ এখনো বাকি।

## প্রথমে hosting পথটি ঠিক করুন

“GitHub-এ live” বলতে আপনি কোনটি চান তা ঠিক করুন:

1. **GitHub Pages:** site URL হবে সাধারণত `https://<OWNER>.github.io/<REPO>/`। এই গাইডের Pages workflow এই পথের জন্য। GitHub Pages website ইন্টারনেটে public থাকে—repository private হলেও। GitHub Free-তে Pages সাধারণত public repository-এর জন্য; private repository থেকে Pages প্রকাশ করতে আপনার plan-এ সেই সুবিধা থাকতে হবে।
2. **GitHub-এ source code, অন্য hosting-এ live site:** Webdev project-কে GitHub-এর সঙ্গে যুক্ত করে পরে Vercel-এর মতো hosting-এ GitHub repository import করা যায়। এতে live site GitHub Pages-এ নয়, hosting provider-এ থাকবে। Manus Publish-ও আলাদা hosting পথ।

বর্তমান project Manus-managed repository-তে আছে। Webdev-এর GitHub connection flow ব্যবহার করলে project-এর canonical repository GitHub-এ switch হয় এবং owner confirmation প্রয়োজন হয়। বর্তমান Webdev workflow-তে managed canonical repository-তে GitHub Actions সমর্থিত নয়। তাই শুধু project-কে GitHub-এ connect করলেই নিচের Pages workflow চলবে ধরে নেবেন না।

GitHub Pages চাইলে সাধারণ, স্বতন্ত্র GitHub repository-তে project-এর source code রাখতে হবে। Webdev project-এর Export/Download Code সুবিধা ব্যবহার করে একটি আলাদা copy তৈরি করুন। এমন export সুবিধা না পেলে repository/remote হাতে বদলাবেন না; আগে Pages-এর বদলে Vercel বা Manus Publish পথ বেছে নিন, অথবা repository স্থানান্তরের জন্য আলাদা নির্দেশনা নিন। একটিমাত্র repository-কে source of truth হিসেবে বেছে নিন এবং copy-গুলোর পরিবর্তন আলাদা করে sync করার ঝুঁকি মাথায় রাখুন।

## 1. Development Preview-তে আগে পরীক্ষা করুন

### Preview খুলুন

- [ ] Manus-এ Rhythm Donor Desk project খুলে **Preview** দেখুন। Preview-র development server port `3000`-এ চলে।
- [ ] Preview না খুললে project-এর `web` development command restart করুন। App নিজে থেকেই `pnpm dev --host 0.0.0.0 --port 3000 --strictPort` দিয়ে চলে।
- [ ] নিজের কম্পিউটারে source code চালালে project folder-এ terminal খুলে নিচের command চালান:

```bash
pnpm install --frozen-lockfile
pnpm dev --host 0.0.0.0 --port 3000 --strictPort
```

Browser-এ `http://localhost:3000` খুলুন। `pnpm install --frozen-lockfile` lockfile-এ নির্দিষ্ট dependency-ই ইনস্টল করে।

### Local Supabase key দিন

Manus Preview-তে browser-safe publishable key project configuration-এ আগে থেকেই রাখা আছে। নিজের কম্পিউটারে app চালালে project root-এ `.env.local` ফাইল তৈরি করে শুধু Supabase **publishable** key দিন:

```dotenv
VITE_SUPABASE_PUBLISHABLE_KEY=আপনার_SUPABASE_PUBLISHABLE_KEY
```

- [ ] Supabase Dashboard → **Project Settings → API Keys** থেকে Publishable key নিন। পুরোনো project-এ শুধু `anon` key দেখালে সেটি browser-safe public key; `service_role` key নয়।
- [ ] `.env.local` Git-এ commit করবেন না। Project-এর `.gitignore` বর্তমানে `.env.*` ignore করে এবং `.env.example` ছাড়া রাখে।
- [ ] App-এর Supabase URL code-এ আছে: `https://oddypojquhkloaiakbqa.supabase.co`। URL বদলানোর দরকার নেই।
- [ ] `VITE_` prefix-যুক্ত মান browser bundle-এ দেখা যায়। Publishable key public ব্যবহারের জন্য, কিন্তু database-কে নিরাপদ রাখে RLS policy।

### স্বয়ংক্রিয় check চালান

```bash
pnpm check
pnpm test
pnpm build
```

- [ ] `pnpm check` TypeScript check-এ সফল।
- [ ] `pnpm test`-এ সব test pass।
- [ ] `pnpm build`-এ `dist/` তৈরি হয়।

এই app-এ আলাদা `preview` package script নেই। Production build স্থানীয়ভাবে দেখতে চাইলে build-এর পর চালান:

```bash
pnpm exec vite preview --host 0.0.0.0 --port 4173 --strictPort
```

তারপর `http://localhost:4173` খুলুন। Vite Preview production build দেখায়; এটি production hosting server নয়।

### UI ও access test চালান

- [ ] কোনো session ছাড়াই Preview খুললে login screen আসে; donor record দেখা যায় না।
- [ ] অনুমোদিত দুই admin-এর প্রতিটি account দিয়ে আলাদা করে login, donor list দেখা এবং logout পরীক্ষা করুন। Password কাউকে chat-এ পাঠাবেন না।
- [ ] ভুল password দিলে login ব্যর্থ হয়। Allowlist-এ নেই এমন email দিলে app সেটিকে admin হিসেবে গ্রহণ করে না।
- [ ] Login-এর পর directory-তে মোট record count দেখুন। কোনো filter ছাড়া count `১৩,৪৭২`-এর সঙ্গে মেলে কি না পরীক্ষা করুন।
- [ ] Phone number-এর পূর্ণ বা আংশিক অংশ দিয়ে search করুন। ফল, matching count এবং loading state পরীক্ষা করুন। Search database-এ চলে; browser-এ পুরো donor dataset আসে না।
- [ ] Blood group, category, minimum donation count, last-donation date range, call-date range এবং “4 months completed” filter আলাদা ও একসঙ্গে পরীক্ষা করুন।
- [ ] Clear filters চাপলে আগের সম্পূর্ণ list ফেরে। কোনো ফল না থাকলে “No donors found” message আসে।
- [ ] Pagination-এ প্রতি page-এ সর্বোচ্চ ১০টি row, Previous/Next, page number input এবং শেষ page পরীক্ষা করুন। Filter বদলালে ফলের page আবার প্রথম page-এ যায়।
- [ ] Mobile বা সরু browser window-তে filter, table scroll, phone link এবং pagination ব্যবহার করে দেখুন।
- [ ] Phone/WhatsApp link সঠিক নম্বরে তৈরি হয় কি না দেখুন। Test চলাকালে বাস্তব donor-কে অপ্রত্যাশিতভাবে কল বা message করবেন না।
- [ ] Browser Developer Tools → Network-এ donor query response দেখুন। একবারে ১০টির বেশি row browser-এ আসা উচিত নয়। Console-এ error নেই কি না দেখুন।

**বাস্তব donor row edit করার আগে থামুন।** Development Preview-ও এই Supabase project ও live donor table ব্যবহার করে। “Save & log call” donor-এর call date আজকের তারিখে বদলায়; “Save note only” note লেখে। Edit-flow পরীক্ষা করতে আলাদা staging Supabase project ও sample data ব্যবহার করুন। Staging না থাকলে live row-তে save করবেন না।

## 2. Supabase Auth ও admin password সেট করুন

Supabase Dashboard-এ project `oddypojquhkloaiakbqa` খুলুন।

### Public signup বন্ধ করুন

- [ ] **Authentication → Sign In / Providers → Email** খুলুন। Email/password provider enabled আছে কি না দেখুন।
- [ ] **Allow new users to sign up** বন্ধ করুন। এতে নতুন visitor নিজে account তৈরি করতে পারবে না; আগে থেকে তৈরি admin account login করতে পারবে।
- [ ] Confirm Email setting চালু রাখুন। Hosted Supabase project-এ email verification সাধারণত default থাকে। Dashboard থেকে account তৈরি করার সময় email confirmed/verified আছে কি না নিশ্চিত করুন।
- [ ] **Authentication → Users → Add user** থেকে নিচের দুটি account তৈরি বা নিশ্চিত করুন:
  - `rhythm.donorcaredpt@gmail.com`
  - `jisan.ahmed.official.2002@gmail.com`
- [ ] প্রতিটি admin-এর জন্য আলাদা, দীর্ঘ password দিন। Password manager-এ রাখুন এবং সংশ্লিষ্ট admin-কে নিরাপদ channel-এ দিন। এই Markdown file, GitHub, email draft বা shared chat-এ password লিখবেন না।
- [ ] দুজন admin-ই login করে দেখুন। App-এ signup form নেই; Supabase Dashboard থেকেই account provision করতে হবে। App-এ password reset screen-ও নেই। Password ভুলে গেলে Supabase Dashboard-এর Auth user management দিয়ে recovery করুন।

### Auth URL configuration

Dashboard → **Authentication → URL Configuration** খুলুন। Supabase Site URL email confirmation ও password recovery link-এর fallback। Production address না পাওয়া পর্যন্ত চূড়ান্ত URL দেবেন না।

- [ ] GitHub Pages project site হলে Site URL দিন: `https://<OWNER>.github.io/<REPO>/`
- [ ] GitHub Pages user/organization site হলে Site URL দিন: `https://<OWNER>.github.io/`। এ ক্ষেত্রে repository নাম `<OWNER>.github.io` হয়।
- [ ] Redirect URL allowlist-এ local development যোগ করুন: `http://localhost:3000/**`
- [ ] Production site-এর exact URL allow করুন। Project site হলে `https://<OWNER>.github.io/<REPO>/`; user/organization site হলে `https://<OWNER>.github.io/`। Supabase-এর URL allowlist-এ প্রয়োজন হলে ওই production path-এর জন্য `/**` যোগ করুন।
- [ ] `OWNER` এবং `REPO`-এর জায়গায় আপনার GitHub account/org ও repository-র আসল নাম বসান। Production redirect-এর জন্য অপ্রয়োজনীয় wildcard ব্যবহার করবেন না।

বর্তমান login `signInWithPassword` ব্যবহার করে, তাই সাধারণ password login-এ redirect লাগে না। Site URL ও allowlist email confirmation/recovery link এবং ভবিষ্যৎ redirect flow-এর জন্য সঠিক রাখা প্রয়োজন।

### RLS access পুনরায় যাচাই করুন

- [ ] Supabase Database → Tables-এ donor table-এর RLS চালু আছে কি না নিশ্চিত করুন।
- [ ] RLS policy শুধু এই দুই admin email-কে donor data পড়া/লেখার অনুমতি দেয় কি না যাচাই করুন। UI allowlist একা database security নয়।
- [ ] Anonymous/incognito browser-এ login ছাড়া donor data পাওয়া যায় না—এটি পরীক্ষা করুন। Anonymous donor-table read আগে denied হিসেবে যাচাই করা হয়েছে।
- [ ] RLS বন্ধ করবেন না এবং public/anon role-কে donor row access দেবেন না। কোনো access error এলে policy ঠিক করুন; public access খুলে সমাধান করবেন না।

## 3. GitHub source repository প্রস্তুত করুন

এই অংশটি GitHub Pages-এর জন্য একটি সাধারণ GitHub repository ধরে লেখা। বর্তমান Manus-managed repo-তে সরাসরি Pages Actions চালানো যাবে ধরে নেবেন না।

- [ ] GitHub.com-এ sign in করুন এবং `rhythm-donor-desk`-এর মতো একটি সাধারণ repository তৈরি করুন। Repository-র `OWNER` ও `REPO` নাম লিখে রাখুন।
- [ ] GitHub Pages ব্যবহার করতে আপনার plan private repo সমর্থন করে কি না যাচাই করুন। Free plan-এ Pages ব্যবহার করতে public repository লাগলে code public হবে। Site নিজেও public থাকবে, private repository থেকেও।
- [ ] Manus project-এর পূর্ণ source copy—যেমন `package.json`, `pnpm-lock.yaml`, `src/`, `index.html`, `vite.config.ts`, `tsconfig` files এবং test files—সঠিকভাবে repository-তে আছে কি না দেখুন। শুধু `dist/` upload করলে GitHub Actions source build করতে পারবে না।
- [ ] কোনো donor CSV, donor data export, `.env.local`, password, Supabase `service_role` key বা access token repository-তে রাখবেন না। Public repository-তে commit করার আগে সম্পূর্ণ file list পর্যালোচনা করুন।
- [ ] Project-এর `.gitignore` বর্তমানে `.env`, `.env.*`, `node_modules/`, `dist/` ignore করে। তবু GitHub-এ push করার আগে নিশ্চিত করুন কোনো credential আগে থেকেই commit হয়নি।
- [ ] Browser app-এ কেবল Supabase publishable key থাকবে। `SUPABASE_SERVICE_ROLE_KEY` importer বা server-side নিরাপদ environment ছাড়া কোথাও ব্যবহার করবেন না। এটি GitHub Actions variable/secret, `.env.local`, source code বা browser bundle-এ দেবেন না।
- [ ] Source code GitHub-এ রাখা এবং site publish করা আলাদা কাজ—একটি সফল repo push মানেই site live নয়।

### GitHub Pages-এর subpath ঠিক করুন

Project repository হলে site root হবে `https://<OWNER>.github.io/<REPO>/`। Vite-কে repository path জানাতে হবে। `vite.config.ts`-এ mode-ভিত্তিক base রাখুন; `<REPO>`-এর জায়গায় repository slug বসান:

```ts
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => ({
  base: mode === "github-pages" ? "/<REPO>/" : "/",
  plugins: [react()],
  build: {
    sourcemap: false,
  },
}));
```

যেমন repository `rhythm-donor-desk` হলে base হবে `"/rhythm-donor-desk/"`। User/organization site repository `<OWNER>.github.io` হলে base হবে `"/"`।

- [ ] `src/App.tsx`-এর header/home link বর্তমানে `href="/"`। Project Pages path-এ এটি domain root-এ চলে যাবে। সেটি `href={import.meta.env.BASE_URL}` করুন।
- [ ] Local development-এ base `/` আছে এবং GitHub Pages build-এ `/<REPO>/` আছে—দুটিই যাচাই করুন।
- [ ] পরিবর্তনের পর `pnpm check`, `pnpm test` এবং Pages mode-এ production preview পরীক্ষা করুন।

### GitHub Actions workflow যোগ করুন

GitHub repository → **Settings → Secrets and variables → Actions → Variables → New repository variable** খুলুন।

- [ ] Variable name দিন `VITE_SUPABASE_PUBLISHABLE_KEY`।
- [ ] Value হিসেবে Supabase browser-safe Publishable key দিন। এটি build শেষে public JavaScript bundle-এ থাকবে; GitHub variable কেবল build configuration-এ value সরবরাহ করে, bundle-এ এটিকে গোপন রাখে না।
- [ ] Repository-তে `.github/workflows/deploy.yml` ফাইল তৈরি করে নিচের workflow দিন। এটি `main` branch push হলে test, build ও GitHub Pages deploy করবে।

```yaml
name: Deploy Vite app to GitHub Pages

on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read

concurrency:
  group: pages
  cancel-in-progress: true

jobs:
  build:
    runs-on: ubuntu-latest
    env:
      VITE_SUPABASE_PUBLISHABLE_KEY: ${{ vars.VITE_SUPABASE_PUBLISHABLE_KEY }}
    steps:
      - name: Check out source
        uses: actions/checkout@v6

      - name: Set up Node.js
        uses: actions/setup-node@v7
        with:
          node-version: 24

      - name: Set up pnpm
        uses: pnpm/action-setup@v4
        with:
          version: 11.25.0

      - name: Install dependencies
        run: pnpm install --frozen-lockfile

      - name: Type-check
        run: pnpm check

      - name: Run tests
        run: pnpm test

      - name: Build for GitHub Pages
        run: pnpm exec vite build --mode github-pages

      - name: Configure Pages
        uses: actions/configure-pages@v6

      - name: Upload Pages artifact
        uses: actions/upload-pages-artifact@v5
        with:
          path: dist

  deploy:
    needs: build
    runs-on: ubuntu-latest
    permissions:
      contents: read
      pages: write
      id-token: write
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - name: Deploy to GitHub Pages
        id: deployment
        uses: actions/deploy-pages@v5
```

- [ ] GitHub repository → **Settings → Pages → Build and deployment → Source**-এ **GitHub Actions** নির্বাচন করুন। `Deploy from a branch` নির্বাচন করবেন না; Vite-কে build করতে Actions workflow দরকার।
- [ ] **Settings → Actions → General → Workflow permissions**-এ repository workflow চালানোর অনুমতি আছে কি না দেখুন। Deploy job-এ `pages: write` ও `id-token: write` permission থাকতে হবে।
- [ ] `.github/workflows/deploy.yml` commit করে `main` branch-এ push করুন। GitHub → **Actions** tab-এ workflow সফল হওয়া পর্যন্ত দেখুন।
- [ ] Workflow fail করলে build log-এ প্রথম error দেখুন। `VITE_SUPABASE_PUBLISHABLE_KEY` অনুপস্থিত হলে login screen-এর Supabase configuration warning আসবে।

### Production build local-এ যাচাই করুন

Repository name বসানোর পর project root-এ চালান:

```bash
pnpm install --frozen-lockfile
pnpm check
pnpm test
pnpm exec vite build --mode github-pages
pnpm exec vite preview --host 0.0.0.0 --port 4173 --strictPort
```

- [ ] Project site হলে `http://localhost:4173/<REPO>/` খুলুন। User/organization site হলে `http://localhost:4173/` খুলুন।
- [ ] Login page, CSS, JavaScript, icons এবং Supabase connection ঠিকভাবে লোড হয় কি না দেখুন। Browser console-এ missing asset/404 error থাকা চলবে না।
- [ ] Site-এ login ও donor read-only workflows পুনরায় পরীক্ষা করুন। Live donor row-তে edit save করবেন না।

## 4. GitHub Pages প্রকাশ যাচাই করুন

- [ ] GitHub Actions-এ build এবং deploy—দুই job-ই green/successful।
- [ ] Actions deploy step-এ দেখানো Pages URL-এ site খুলুন। Project site URL সাধারণত `https://<OWNER>.github.io/<REPO>/`; user/organization site URL `https://<OWNER>.github.io/`।
- [ ] Public URL-এ login screen দেখা যায় এবং CSS/assets load হয়। `/<REPO>/` path বাদ দিয়ে root URL খুললে ভুল page আসতে পারে—এটি project site-এর স্বাভাবিক path।
- [ ] Password দিয়ে অনুমোদিত admin login করতে পারেন। ভুল password ও অঅনুমোদিত email login পায় না।
- [ ] Login ছাড়া donor data দেখা যায় না। Supabase RLS-ই data access আটকে রাখে; শুধু login screen দেখে নিরাপত্তা ধরে নেবেন না।
- [ ] দুই admin-এর account দিয়ে আলাদা করে login/logout পরীক্ষা সম্পন্ন।
- [ ] Supabase → Auth → URL Configuration-এ final Pages URL Site URL এবং allowlist-এ আছে। Local testing-এর `http://localhost:3000/**` রাখা হয়েছে।
- [ ] GitHub Pages website public—এটি মেনে নিলে তবেই URL অন্যদের সঙ্গে share করুন। Public site-এ sign-in page ও frontend code দেখা গেলেও RLS ছাড়া donor data কোনোভাবেই প্রকাশ করবেন না।

## 5. নিয়মিত development ও update চালানো

প্রতিবার code পরিবর্তনের আগে বা পরে:

- [ ] Manus Preview port `3000`-এ চালিয়ে UI যাচাই করুন। Local copy হলে `.env.local`-এ শুধু publishable key দিয়ে `pnpm dev --host 0.0.0.0 --port 3000 --strictPort` চালান।
- [ ] `pnpm check`, `pnpm test` এবং `pnpm build` চালান। Pages-এ release করার আগে `pnpm exec vite build --mode github-pages`-ও চালান।
- [ ] GitHub Actions-এ green build/deploy না দেখা পর্যন্ত নতুন live URL ঘোষণা করবেন না।
- [ ] Donor edit বা call logging কেবল নির্ধারিত, অনুমোদিত record-এ করুন। Code test-এর নামে live data বদলাবেন না।
- [ ] Supabase project-এর একমাত্র browser key হলো publishable key। Service-role key কখনো browser, GitHub Pages output, GitHub repository বা chat-এ দেবেন না।
- [ ] CSV re-import, duplicate cleanup বা data correction এই deployment checklist-এর অংশ নয়। বর্তমান verified ১৩,৪৭২টি row অপরিবর্তিত রাখুন।

## সহায়ক official documentation

- [GitHub Pages: custom workflow](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)
- [GitHub Pages: publishing source নির্বাচন](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
- [Vite: static deployment ও GitHub Pages](https://vite.dev/guide/static-deploy)
- [Supabase Auth: redirect URL configuration](https://supabase.com/docs/guides/auth/redirect-urls)
- [Supabase Auth: password login](https://supabase.com/docs/guides/auth/passwords)
- [Supabase Auth: general configuration ও signup control](https://supabase.com/docs/guides/auth/general-configuration)
