import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const html = await readFile(new URL("../index.html", import.meta.url), "utf8");

test("uses the approved monochrome palette", () => {
  assert.match(html, /--bg:\s*#101214/i);
  assert.match(html, /--panel:\s*#202428/i);
  assert.match(html, /--line:\s*#45494D/i);
});

test("shows the exact copy-ready vessel line in a prominent result area", () => {
  assert.match(html, /id="primaryPositionLine"/);
  assert.match(html, /Vessel Name \| MMSI \| Latitude \| Longitude \|/);
  assert.match(html, /Latitude \+\(lat===null\?"":safe\(lat\)\)/);
  assert.match(html, /Longitude \+\(lon===null\?"":safe\(lon\)\)/);
});

test("uses a responsive compact two-column result layout", () => {
  assert.match(html, /class="results-grid"/);
  assert.match(html, /@media\s*\(max-width:\s*760px\)/);
  assert.match(html, /grid-template-columns:\s*1fr/);
});

test("includes identity, ownership, particulars and communication panels", () => {
  for (const label of [
    "VESSEL IDENTITY",
    "OWNERSHIP &amp; MANAGEMENT",
    "VESSEL PARTICULARS",
    "COMMUNICATION DETAILS"
  ]) assert.ok(html.includes(label), `missing panel: ${label}`);
});

test("retains existing search, UTC, copy, cable and reference features", () => {
  for (const marker of [
    'id="mmsi"', 'id="searchBtn"', 'id="copyPositionBtn"',
    'id="topCopyPositionBtn"', 'LAST AIS REPORT (UTC)',
    "showNearestCables", "CABLE_GEOJSON_URL",
    "www.marinetraffic.com", "www.equasis.org",
    "gisis.imo.org", "www.inmarsat.com/customer-service/ships-directory/"
  ]) assert.ok(html.includes(marker), `missing preserved feature: ${marker}`);
});

test("does not fabricate TELEX or ownership values", () => {
  assert.match(html, /NOT SUPPLIED|UNVERIFIED/i);
  assert.match(html, /p\.telex|part\.telex|p\.ntlx/i);
});
