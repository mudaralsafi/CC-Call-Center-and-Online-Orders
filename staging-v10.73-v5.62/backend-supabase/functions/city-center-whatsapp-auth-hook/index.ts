import { sendWhatsAppCode } from "./handler.ts";

Deno.serve(request => sendWhatsAppCode(request));
