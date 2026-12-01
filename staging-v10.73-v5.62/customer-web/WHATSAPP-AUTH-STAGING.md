# Customer sign-in through WhatsApp on Staging

Customers enter an Iraqi mobile number, then verify a six-digit WhatsApp code. Supabase Auth owns code generation, expiry, and verification. The first sign-in for a profile without a name opens the existing profile form. Checkout resumes with the cart after verification and profile completion.

## Connect Meta

1. In Meta for Developers, open the City Center app with WhatsApp Cloud API. Use a registered Staging sender and create a **Copy code** authentication template in WhatsApp Manager. Wait for the template to be approved. The optional expiry text should match the Supabase OTP expiry.
2. Publish the `city-center-whatsapp-auth-hook` Edge Function to Supabase Staging. It accepts a signed HTTP Auth hook and makes a WhatsApp Cloud API request. Generate the signing secret in **Authentication → Hooks → Send SMS** when registering the function URL.
3. Store the configuration as Supabase Edge Function secrets. Keep the Meta access token and the Auth hook signing secret server-side.

| Secret name | Value |
| --- | --- |
| `CC_WHATSAPP_AUTH_HOOK_SECRET` | Supabase HTTP hook signing secret |
| `CC_WHATSAPP_META_ACCESS_TOKEN` | Meta token authorized to send messages from this sender |
| `CC_WHATSAPP_META_PHONE_NUMBER_ID` | Meta Phone Number ID for the sender |
| `CC_WHATSAPP_META_AUTH_TEMPLATE` | Approved authentication template name |
| `CC_WHATSAPP_META_TEMPLATE_LANGUAGE` | Approved template locale, defaults to `ar` |
| `CC_WHATSAPP_META_GRAPH_VERSION` | Supported Graph API version for the Meta app |

4. Enable Phone sign-in and sign-up on Staging with automatic phone confirmation off and six-digit OTPs. The **Send SMS** hook is the Supabase Auth extension point that sends the phone code through Meta. Leave the SMS provider unconfigured. Use at least a 60-second resend interval and set hosted Auth rate limits for the Staging test volume.
5. On Staging, request a real code using a test recipient. Verify wrong-code handling, completion of the name, return to the same cart, and re-sign-in with the same saved account. Check the Meta message status and confirm no OTP or phone number is returned in errors.

Run the offline hook tests from the repository root with:

```shell
deno test --no-lock staging-v10.73-v5.62/backend-supabase/functions/city-center-whatsapp-auth-hook/handler_test.ts
```

[Supabase Send SMS Hook](https://supabase.com/docs/guides/auth/auth-hooks/send-sms-hook) · [Meta copy-code authentication templates](https://developers.facebook.com/documentation/business-messaging/whatsapp/templates/authentication-templates/copy-code-button-authentication-templates)
