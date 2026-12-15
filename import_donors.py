#!/usr/bin/env python3
"""Import the supplied donor CSV to Supabase without deduplication or source cleanup.

Requires SUPABASE_SERVICE_ROLE_KEY in the environment. The key is never printed or saved.
"""
import csv
import datetime as dt
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

SUPABASE_URL = "https://oddypojquhkloaiakbqa.supabase.co"
TABLE_URL = SUPABASE_URL + "/rest/v1/donors"
CSV_PATH = "/home/ubuntu/upload/DonorsData-DonorsData.csv"
EXPECTED_HEADERS = [
    "Donor Name", "Blood Group", "Donation Count", "Last Donation Date",
    "Phone No.", "Address", "Category", "Call Date", "Note",
]
BATCH_SIZE = 250
PAGE_SIZE = 1000


def request(url, method="GET", payload=None, prefer=None):
    key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY")
    if not key:
        raise RuntimeError("SUPABASE_SERVICE_ROLE_KEY is not available in this runtime.")
    headers = {
        "apikey": key,
        "Authorization": "Bearer " + key,
        "Accept": "application/json",
        "User-Agent": "RhythmDonorCSVImporter/1.0",
    }
    if payload is not None:
        headers["Content-Type"] = "application/json"
    if prefer:
        headers["Prefer"] = prefer
    data = json.dumps(payload, ensure_ascii=False).encode("utf-8") if payload is not None else None
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=60) as response:
            body = response.read()
            return response.status, response.headers, body
    except urllib.error.HTTPError as exc:
        # Print the server's safe error payload, never headers containing credentials.
        detail = exc.read(2048).decode("utf-8", "replace")
        raise RuntimeError(f"Supabase returned HTTP {exc.code}: {detail}") from None


def parse_date(raw):
    value = raw.strip()
    if not value:
        return None
    for fmt in ("%d.%m.%Y", "%d/%m/%Y", "%Y-%m-%d"):
        try:
            return dt.datetime.strptime(value, fmt).date().isoformat()
        except ValueError:
            continue
    return None


def read_csv():
    with open(CSV_PATH, "r", encoding="utf-8-sig", newline="") as stream:
        reader = csv.DictReader(stream)
        if reader.fieldnames != EXPECTED_HEADERS:
            raise RuntimeError("CSV headers differ from the expected nine source columns; no rows were sent.")
        source_rows = list(reader)
    if len(source_rows) != 13472:
        raise RuntimeError(f"Expected 13,472 data rows, found {len(source_rows)}; no rows were sent.")

    rows = []
    for source_row, raw in enumerate(source_rows, start=2):
        # Keep original cell strings untouched in the text fields and source_payload.
        count_raw = raw["Donation Count"] or ""
        count_text = count_raw.strip()
        donation_count = int(count_text) if re.fullmatch(r"[0-9]+", count_text) else None
        phone = raw["Phone No."] or ""
        phone_digits = re.sub(r"[^0-9]", "", phone)
        payload = {
            "Donor Name": raw["Donor Name"] or "",
            "Blood Group": raw["Blood Group"] or "",
            "Donation Count": count_raw,
            "Last Donation Date": raw["Last Donation Date"] or "",
            "Phone No.": phone,
            "Address": raw["Address"] or "",
            "Category": raw["Category"] or "",
            "Call Date": raw["Call Date"] or "",
            "Note": raw["Note"] or "",
        }
        rows.append({
            "source_row": source_row,
            "donor_name": payload["Donor Name"],
            "blood_group": payload["Blood Group"],
            "donation_count": donation_count,
            "donation_count_raw": count_raw,
            "last_donation_date": parse_date(payload["Last Donation Date"]),
            "last_donation_date_raw": payload["Last Donation Date"],
            "phone_no": phone,
            "phone_digits": phone_digits,
            "address": payload["Address"],
            "category": payload["Category"],
            "call_date": parse_date(payload["Call Date"]),
            "call_date_raw": payload["Call Date"],
            "note": payload["Note"],
            "source_payload": payload,
        })
    return rows


def existing_source_rows():
    found = set()
    start = 0
    while True:
        query = urllib.parse.urlencode({
            "select": "source_row",
            "order": "source_row.asc",
            "limit": str(PAGE_SIZE),
            "offset": str(start),
        })
        status, headers, body = request(TABLE_URL + "?" + query, prefer="count=exact")
        if status not in (200, 206):
            raise RuntimeError(f"Unexpected status while checking existing rows: {status}")
        page = json.loads(body)
        found.update(int(item["source_row"]) for item in page)
        if len(page) < PAGE_SIZE:
            break
        start += PAGE_SIZE
    return found


def main():
    rows = read_csv()
    expected = set(range(2, len(rows) + 2))
    existing = existing_source_rows()
    unexpected = existing - expected
    if unexpected:
        raise RuntimeError(
            f"Target table already contains {len(unexpected)} source_row value(s) outside this CSV; stopped without importing."
        )
    missing = expected - existing
    print(f"CSV validated: {len(rows)} source rows; existing matching rows: {len(existing)}; to insert: {len(missing)}.")

    for start in range(0, len(rows), BATCH_SIZE):
        batch = [row for row in rows[start:start + BATCH_SIZE] if row["source_row"] in missing]
        if not batch:
            continue
        query = urllib.parse.urlencode({"on_conflict": "source_row"})
        request(
            TABLE_URL + "?" + query,
            method="POST",
            payload=batch,
            prefer="resolution=ignore-duplicates,return=minimal",
        )
        inserted_through = min(start + BATCH_SIZE, len(rows))
        print(f"Submitted source rows through {inserted_through} / {len(rows)}.")
        time.sleep(0.05)

    final_rows = existing_source_rows()
    if final_rows != expected:
        missing_after = len(expected - final_rows)
        extra_after = len(final_rows - expected)
        raise RuntimeError(f"Verification failed: missing={missing_after}, unexpected={extra_after}.")
    print(f"IMPORT VERIFIED: {len(final_rows)} CSV rows are present; source-row order and duplicate phone records were retained.")


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print(f"Import stopped: {exc}", file=sys.stderr)
        sys.exit(1)
