# Rhythm Donor Desk

Rhythm Donor Desk হলো Supabase Auth ও Postgres-ভিত্তিক private donor-management web app। এখানে search, filter, ১০টি করে pagination, phone/WhatsApp quick links এবং donor edit আছে। Search, count ও pagination Supabase-এ চলে; browser-এ একবারে সর্বোচ্চ ১০টি donor record আসে।

## Supabase Auth চালু করার শেষ ধাপ

অ্যাপটি email/password login ব্যবহার করে, কিন্তু নতুন account তৈরি করার কোনো signup form নেই। Supabase Dashboard-এ:

1. **Authentication → Settings** খুলে public/new user signups বন্ধ করুন (যেমন **Allow new users to sign up** toggle off)।
2. **Authentication → Users → Add user** থেকে এই দুইটি account তৈরি/নিশ্চিত করুন:
   - `rhythm.donorcaredpt@gmail.com`
   - `jisan.ahmed.official.2002@gmail.com`
3. প্রত্যেক admin-এর জন্য আলাদা শক্তিশালী password সেট করুন এবং সেই account-এর admin-কে নিরাপদে দিন। তারপর app-এর sign-in screen-এ email ও password দিয়ে প্রবেশ করুন।

অ্যাপের email allowlist শুধু interface guard; donor data-এর আসল নিরাপত্তা Supabase Postgres RLS policy-তে একই দুই email যাচাই করে। Anonymous donor-table read পরীক্ষা করা হয়েছে এবং তা denied হয়েছে।

## ডেটা ও নিরাপত্তা

অনুমোদিত CSV থেকে ঠিক **১৩,৪৭২টি** row import ও count-verify করা হয়েছে। Duplicate phone row, source order, leading zero, blank এবং atypical source value পরিষ্কার বা deduplicate করা হয়নি; raw CSV fields `source_payload` ও raw text columns-এ রাখা হয়েছে।

Browser app শুধু Supabase publishable key ব্যবহার করে। `SUPABASE_SERVICE_ROLE_KEY` শুধুমাত্র one-time importer-এর জন্য; এটি browser bundle-এ নেই।

## Development

```bash
pnpm install --frozen-lockfile
pnpm dev --host 0.0.0.0 --port 3000 --strictPort
```

যাচাইয়ের জন্য:

```bash
pnpm check
pnpm test
pnpm build
```

Project-এ static build configuration প্রস্তুত, কিন্তু auto-publish বন্ধ—এই কাজ নিজে থেকে site publish করেনি।
