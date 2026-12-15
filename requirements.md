# Rhythm Donor Management — পণ্যের প্রয়োজনীয়তা

## ব্যবহারকারী ও প্রবেশাধিকার
- অ্যাপটি ব্যক্তিগত, কেবল অনুমোদিত দুই অ্যাডমিন ব্যবহার করবেন: `rhythm.donorcaredpt@gmail.com` এবং `jisan.ahmed.official.2002@gmail.com`।
- লগইন হবে Supabase Auth দিয়ে; public signup থাকবে না।
- donor data পড়া/লেখা Supabase Postgres RLS-এ অ্যাডমিনের ইমেইল যাচাই করে সীমাবদ্ধ করতে হবে। UI-তে লগইন লুকানোই যথেষ্ট নয়।
- কোনো service/secret key browser bundle-এ যাবে না।

## বিদ্যমান কাজের প্রবাহ বজায় রাখা
- ফোন নম্বর দিয়ে substring search; blood group, category, minimum donation count, donation date range এবং call date range filter।
- “৪ মাস পূর্ণ” ফিল্টার, matched donor count, প্রতি পৃষ্ঠায় ১০টি row, স্থির ordering, pagination এবং নির্দিষ্ট পৃষ্ঠায় যাওয়া।
- donor table-এর কলাম: Donor Name, Blood Group, Donation Count, Last Donation Date, Phone No., Address, Category, Call Date, Note।
- ফোন/WhatsApp quick links; বাংলাদেশের নম্বর `0...` বা `880...` ফরম্যাটে কাজ করবে।
- Donation Count, Last Donation Date, Address, Category, Note সম্পাদনা; সাধারণ Note save-এ Call Date আপডেট, “Note only” save-এ Call Date অপরিবর্তিত।

## গতি
- সম্পূর্ণ dataset কখনো browser-এ লোড করা যাবে না। সার্চ, ফিল্টার, count ও pagination server/database side-এ হবে; একবারে সর্বোচ্চ ১০টি record client-এ যাবে।
- phone/search/filter/order-এর জন্য measured query pattern অনুযায়ী index থাকবে। Pagination deterministic হবে।

## ডেটা আমদানি
- `/home/ubuntu/upload/DonorsData-DonorsData.csv`-এর ১৩,৪৭২টি data row ব্যবহারকারী CSV যেমন আছে তেমনই import করতে বলেছেন। কোনো deduplication, deletion, correction বা cleaning নয়।
- source-row order ও duplicate phone rows অক্ষুণ্ণ রাখতে হবে; leading zero phone-এ রাখতে হবে। Blank ও atypical values preserve করতে হবে; typed/date search columns থাকলে source string-ও সংরক্ষিত থাকতে হবে।
- import-এর আগে/পরে header ও row count reconcile হবে। Live Supabase-এ schema/row writes কেবল user-এর explicit import approval-এর অধীনে।

## স্পষ্টভাবে scope-এর বাইরে
- CSV values normalize করে source overwrite করা, duplicates merge/delete করা, records বাদ দেওয়া, app থেকে admin/signup configuration পরিবর্তন করা।
