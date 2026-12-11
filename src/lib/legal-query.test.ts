import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { legalQuerySchema, requireAcceptedQuery, sendLegalQuery, LEGAL_QUERY_ENDPOINT } from "./legal-query";

const query = {
  name: "Test Visitor", email: "visitor@example.com", phone: "+91 8392931025",
  country: "India", subject: "Legal consultation", message: "This is a test legal query for validation.",
};

describe("legal-query delivery", () => {
  test("requires all six requested fields including phone", () => {
    for (const field of Object.keys(query)) {
      assert.equal(legalQuerySchema.safeParse({ ...query, [field]: "" }).success, false);
    }
    assert.equal(legalQuerySchema.safeParse(query).success, true);
  });
  test("rejects invalid email and phone inputs", () => {
    assert.equal(legalQuerySchema.safeParse({ ...query, email: "not-an-email" }).success, false);
    assert.equal(legalQuerySchema.safeParse({ ...query, phone: "invalid-phone" }).success, false);
  });
  test("never treats an HTTP-200 failure or malformed response as acceptance", () => {
    for (const response of [{ success: false }, { success: "false" }, {}, "<html>Thanks</html>"]) {
      assert.throws(() => requireAcceptedQuery(response));
    }
  });
  test("pending owner activation is not delivery success", () => {
    assert.throws(() => requireAcceptedQuery({ success: true, message: "Please activate your form" }));
  });
  test("accepts both documented success representations", () => {
    assert.doesNotThrow(() => requireAcceptedQuery({ success: true }));
    assert.doesNotThrow(() => requireAcceptedQuery({ success: "true", message: "Form submitted successfully" }));
  });
  test("sends validated fields to the AJAX endpoint with reply-to and exact source URL", async () => {
    const original = globalThis.fetch;
    let requestedUrl = "";
    let body: Record<string, string> = {};
    globalThis.fetch = (async (url, options) => {
      requestedUrl = String(url);
      body = JSON.parse(String(options?.body));
      return new Response(JSON.stringify({ success: "true" }), { status: 200 });
    }) as typeof fetch;
    try {
      await sendLegalQuery(query, "https://www.infertilitylegalsolutions.com/contact");
      assert.equal(requestedUrl, LEGAL_QUERY_ENDPOINT);
      assert.equal(requestedUrl, "https://formsubmit.co/ajax/infertilitylegalsolutions@gmail.com");
      assert.equal(body._replyto, query.email);
      assert.equal(body._url, "https://www.infertilitylegalsolutions.com/contact");
      assert.equal(body.message, query.message);
    } finally { globalThis.fetch = original; }
  });
});