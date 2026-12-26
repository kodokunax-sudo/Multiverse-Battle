import { Webhook } from "npm:standardwebhooks@1";

type AuthEmailPayload = {
  user?: { email?: string; new_email?: string };
  email_data?: { token?: string | number; token_new?: string | number; email_action_type?: string };
};

const json = (
  body: Record<string, unknown>,
  status = 200,
  extraHeaders: HeadersInit = {},
) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      ...extraHeaders,
    },
  });

const HTML_ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (char) => HTML_ESCAPES[char] ?? char);

const isEmail = (value: unknown): value is string =>
  typeof value === "string" &&
  value.length <= 254 &&
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

const normalizeOtp = (value: unknown): string => {
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" && Number.isSafeInteger(value)) return String(value);
  return "";
};

const isOtp = (value: string): boolean => /^\d{6,10}$/.test(value);

const OTP_MESSAGES: Record<string, { subject: string; heading: string; body: string }> = {
  signup: {
    subject: "Код подтверждения Multiverse Battle",
    heading: "Подтверждение регистрации",
    body: "Введи этот код в игре, чтобы подтвердить электронную почту и завершить создание аккаунта.",
  },
  recovery: {
    subject: "Код для сброса пароля Multiverse Battle",
    heading: "Сброс пароля",
    body: "Введи этот код в игре, чтобы подтвердить сброс пароля. Затем задай новый пароль.",
  },
  magiclink: {
    subject: "Код входа в Multiverse Battle",
    heading: "Вход в аккаунт",
    body: "Введи этот одноразовый код в приложении, чтобы войти в аккаунт.",
  },
  invite: {
    subject: "Приглашение в Multiverse Battle",
    heading: "Приглашение",
    body: "Используй этот одноразовый код в приложении, чтобы подтвердить приглашение.",
  },
  email: {
    subject: "Код подтверждения Multiverse Battle",
    heading: "Подтверждение электронной почты",
    body: "Введи этот код в приложении, чтобы подтвердить электронную почту.",
  },
  reauthentication: {
    subject: "Код проверки Multiverse Battle",
    heading: "Подтверждение личности",
    body: "Введи этот одноразовый код в приложении для подтверждения действия.",
  },
};

const NOTIFICATION_MESSAGES: Record<string, { subject: string; heading: string; body: string }> = {
  password_changed_notification: {
    subject: "Пароль Multiverse Battle изменён",
    heading: "Пароль изменён",
    body: "Пароль твоего аккаунта был изменён. Если это сделал не ты, немедленно запроси сброс пароля.",
  },
  email_changed_notification: {
    subject: "Почта Multiverse Battle изменена",
    heading: "Электронная почта изменена",
    body: "Адрес электронной почты аккаунта был изменён. Если это сделал не ты, обратись в поддержку.",
  },
  phone_changed_notification: {
    subject: "Телефон аккаунта изменён",
    heading: "Номер телефона изменён",
    body: "Номер телефона аккаунта был изменён. Если это сделал не ты, проверь безопасность аккаунта.",
  },
  identity_linked_notification: {
    subject: "Способ входа добавлен",
    heading: "Способ входа добавлен",
    body: "К аккаунту Multiverse Battle был привязан новый способ входа. Если это сделал не ты, проверь безопасность аккаунта.",
  },
  identity_unlinked_notification: {
    subject: "Способ входа удалён",
    heading: "Способ входа удалён",
    body: "От аккаунта Multiverse Battle был отвязан способ входа. Если это сделал не ты, проверь безопасность аккаунта.",
  },
  mfa_factor_enrolled_notification: {
    subject: "Добавлена двухэтапная проверка",
    heading: "Добавлен способ проверки",
    body: "Для аккаунта был добавлен новый способ двухэтапной проверки. Если это сделал не ты, проверь безопасность аккаунта.",
  },
  mfa_factor_unenrolled_notification: {
    subject: "Удалена двухэтапная проверка",
    heading: "Удалён способ проверки",
    body: "Для аккаунта был удалён способ двухэтапной проверки. Если это сделал не ты, проверь безопасность аккаунта.",
  },
};

async function sendEmail(
  to: string,
  subject: string,
  heading: string,
  body: string,
  token?: string,
) {
  const apiKey = Deno.env.get("RESEND_API_KEY");
  const from = Deno.env.get("EMAIL_FROM");
  if (!apiKey || !from) {
    console.error("Auth email provider configuration is incomplete", {
      hasResendApiKey: Boolean(apiKey),
      hasEmailFrom: Boolean(from),
    });
    throw new Error("EMAIL_PROVIDER_NOT_CONFIGURED");
  }

  const safeHeading = escapeHtml(heading);
  const safeBody = escapeHtml(body);
  const tokenBlock = token
    ? '<div style="margin:28px 0;padding:20px 16px;border:1px solid #29334b;border-radius:12px;background:#111827;text-align:center;">' +
      '<span style="display:block;color:#9ca3af;font-size:12px;margin-bottom:10px;">ОДНОРАЗОВЫЙ КОД</span>' +
      '<strong style="display:block;color:#ffffff;font:700 34px/1.3 Arial,sans-serif;letter-spacing:10px;">' +
      token + '</strong></div>'
    : "";

  const html =
    '<!doctype html><html lang="ru"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1"></head>' +
    '<body style="margin:0;padding:28px 12px;background:#090d18;color:#e5e7eb;font-family:Arial,sans-serif;">' +
    '<main style="max-width:480px;margin:0 auto;padding:28px 24px;border:1px solid #283247;border-radius:16px;background:#111827;">' +
    '<p style="margin:0 0 12px;color:#8ca8ff;font-size:11px;font-weight:700;letter-spacing:2px;">MULTIVERSE BATTLE</p>' +
    '<h1 style="margin:0 0 12px;color:#fff;font-size:23px;">' + safeHeading + '</h1>' +
    '<p style="margin:0;color:#cbd5e1;font-size:15px;line-height:1.6;">' + safeBody + '</p>' +
    tokenBlock +
    '<p style="margin:20px 0 0;color:#94a3b8;font-size:12px;line-height:1.6;">' +
    'Не сообщай этот код другим. Если ты не запрашивал это действие, просто проигнорируй письмо.</p>' +
    '</main></body></html>';

  let response: Response;
  try {
    response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: "Bearer " + apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [to], subject, html }),
      signal: AbortSignal.timeout(8_000),
    });
  } catch (error) {
    console.error("Auth email provider request failed", {
      errorName: error instanceof Error ? error.name : "UnknownError",
    });
    throw new Error("AUTH_EMAIL_PROVIDER_UNREACHABLE");
  }

  if (!response.ok) {
    const responseBody = await response.text().catch(() => "");
    let providerPayload: Record<string, unknown> = {};
    try {
      const parsed = JSON.parse(responseBody);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        providerPayload = parsed as Record<string, unknown>;
      }
    } catch {
      // Keep a short sanitized text fallback for non-JSON provider responses.
    }
    const rawProviderMessage = typeof providerPayload.message === "string"
      ? providerPayload.message
      : responseBody;
    const safeProviderMessage = rawProviderMessage
      .replace(/\\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\\.[A-Z]{2,}\\b/gi, "[email redacted]")
      .replace(/Bearer\\s+\\S+/gi, "Bearer [redacted]")
      .replace(/\\b(?:re|whsec)_[A-Za-z0-9_-]{12,}\\b/g, "[secret redacted]")
      .replace(/\\b\\d{6,10}\\b/g, "[number redacted]")
      .slice(0, 300);
    console.error("Auth email provider rejected message", {
      status: response.status,
      providerErrorName: typeof providerPayload.name === "string"
        ? providerPayload.name.slice(0, 80)
        : undefined,
      providerErrorMessage: safeProviderMessage || "[empty provider response]",
    });
    throw new Error("AUTH_EMAIL_DELIVERY_FAILED");
  }
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const hookSecret = Deno.env.get("SEND_EMAIL_HOOK_SECRET");
  if (!hookSecret) {
    console.error("Auth email hook secret is not configured");
    return json({ error: "Email hook is not configured" }, 503);
  }

  const contentLength = Number(req.headers.get("content-length") ?? "0");
  if (contentLength > 20_000) return json({ error: "Request too large" }, 413);

  const rawBody = await req.text();
  if (new TextEncoder().encode(rawBody).byteLength > 20_000) {
    return json({ error: "Request too large" }, 413);
  }

  let payload: AuthEmailPayload;
  try {
    const webhook = new Webhook(hookSecret.replace(/^v1,whsec_/, ""));
    payload = webhook.verify(rawBody, Object.fromEntries(req.headers)) as AuthEmailPayload;
  } catch {
    return json({ error: "Invalid webhook signature" }, 401);
  }

  const to = payload.user?.email;
  const newEmail = payload.user?.new_email;
  const emailData = payload.email_data;
  const action = emailData?.email_action_type;

  if (!isEmail(to) || !emailData || typeof action !== "string") {
    return json({ error: "Invalid auth email event" }, 400);
  }

  try {
    const notification = NOTIFICATION_MESSAGES[action];
    if (notification) {
      await sendEmail(to, notification.subject, notification.heading, notification.body);
      return json({});
    }

    if (action === "email_change") {
      // Secure Email Change: send one OTP to the current address and another to the new address.
      const currentEmailToken = normalizeOtp(emailData.token);
    const newEmailToken = normalizeOtp(emailData.token_new);
    if (
        isEmail(newEmail) &&
        isOtp(currentEmailToken) &&
        isOtp(newEmailToken)
      ) {
        await Promise.all([
          sendEmail(
            to,
            "Код подтверждения смены почты",
            "Подтверждение текущей почты",
            "Введи этот код, чтобы подтвердить изменение адреса электронной почты.",
            currentEmailToken,
          ),
          sendEmail(
            newEmail,
            "Код подтверждения смены почты",
            "Подтверждение новой почты",
            "Введи этот код, чтобы завершить изменение адреса электронной почты.",
            newEmailToken,
          ),
        ]);
        return json({});
      }

      // Without Secure Email Change there is a single OTP for the new address.
      const singleToken = normalizeOtp(emailData.token_new) || normalizeOtp(emailData.token);
      const recipient = isEmail(newEmail) ? newEmail : to;
      if (!isOtp(singleToken)) {
        return json({ error: "Missing email change code" }, 400);
      }
      await sendEmail(
        recipient,
        "Код подтверждения смены почты",
        "Подтверждение новой почты",
        "Введи этот код, чтобы завершить изменение адреса электронной почты.",
        singleToken,
      );
      return json({});
    }

    const template = OTP_MESSAGES[action];
    const otp = normalizeOtp(emailData.token);
    if (!template || !isOtp(otp)) {
      // Never log the OTP, email address, or token hash. Metadata is enough to diagnose
      // an Auth configuration mismatch without leaking authentication material.
      console.error("Unsupported or incomplete auth email event", {
        action,
        tokenType: typeof emailData.token,
        tokenLength: otp.length,
        tokenIsNumeric: /^\d+$/.test(otp),
      });
      return json({ error: "Unsupported auth email event" }, 400);
    }

    await sendEmail(to, template.subject, template.heading, template.body, otp);
    return json({});
  } catch (error) {
    console.error("Auth email delivery failed", {
      errorName: error instanceof Error ? error.name : "UnknownError",
      errorCode: error instanceof Error ? error.message : "UNKNOWN",
    });
    return json({ error: "Could not deliver auth email" }, 503, { "retry-after": "true" });
  }
});
