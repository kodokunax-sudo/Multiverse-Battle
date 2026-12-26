# Supabase Auth: OTP-коды для регистрации и сброса пароля

В Multiverse Battle уже реализован клиентский OTP-процесс:

- Регистрация: `auth.signUp()` → `auth.verifyOtp({ email, token, type: 'email' })`.
- Сброс пароля: `auth.resetPasswordForEmail()` → `auth.verifyOtp({ email, token, type: 'recovery' })` → `auth.updateUser({ password })`.

## Почему приходила ссылка

Встроенная отправка Supabase использовала обычный шаблон с `{{ .ConfirmationURL }}`. В этом проекте нельзя рассчитывать на редактирование встроенных Auth-шаблонов: проект находится на Free и создан 10 октября 2026 года. По документации Supabase, для Free-проектов, созданных начиная с 3 июня 2026 года, редактирование шаблонов со встроенным почтовым сервисом ограничено.

При этом сам **Send Email Hook доступен на Free**. Поэтому решение не требует перехода на платный тариф: Auth передаёт событие в нашу Edge Function, а она отправляет OTP через существующую интеграцию Resend.

## Уже сделано в проекте

- Создана и развёрнута Edge Function `auth-email-hook`.
- В ней проверяется подпись Supabase Standard Webhooks.
- Для регистрации и сброса пароля отправляется числовой OTP длиной 6–10 цифр, в соответствии с настройкой Supabase.
- В письмах нет ссылок подтверждения.
- Поддержаны остальные стандартные Auth-письма и уведомления, чтобы подключение Hook не ломало другие действия аккаунта.
- JWT-проверка Edge Function отключена, как требуется для HTTP Hook до входа пользователя; вместо неё проверяется криптографическая подпись webhook.

URL функции:

```text
https://pgawqdrnyhirqmeacdai.supabase.co/functions/v1/auth-email-hook
```

## Последний шаг: включить Send Email Hook в Supabase

Эту настройку нужно выполнить в панели Supabase. Доступный подключённый инструмент может развернуть Edge Function, но не может безопасно записать секрет проекта и включить Auth Hook.

1. Открой проект **multiverse-battle** → **Authentication → Hooks**.
2. Создай Hook типа **Send Email**, выбери **HTTP**.
3. Вставь URL функции, указанный выше.
4. Сгенерируй секрет Hook. Скопируй его целиком, включая префикс `v1,whsec_`.
5. В **Edge Functions → Secrets** добавь секрет с именем `SEND_EMAIL_HOOK_SECRET` и значением из предыдущего шага. Код функции сам убирает префикс `v1,whsec_` перед проверкой подписи.
6. Убедись, что в Edge Function Secrets также существуют `RESEND_API_KEY` и `EMAIL_FROM`. Они используются существующей функцией `send-email`; Auth Hook переиспользует их.
7. Сохрани и включи Hook. Не проверяй регистрацию или сброс пароля, пока секрет не добавлен в Edge Function Secrets.

Также проверь в **Authentication → Sign In / Providers → Email**, что провайдер Email включён и **Confirm email** активирован. Без подтверждения почты Supabase может сразу создать сессию и не отправить код регистрации.

Включённый Send Email Hook заменяет встроенную SMTP-отправку Auth-писем. Поэтому после его активации Supabase будет передавать Auth-письма в функцию, а Resend будет отправлять их без ссылок.

## Проверка после включения

Проверь два отдельных сценария:

- Регистрация нового адреса: должно прийти письмо с темой «Код подтверждения Multiverse Battle». Ввод шести цифр завершает регистрацию.
- Восстановление существующего аккаунта: должно прийти письмо «Код для сброса пароля Multiverse Battle». После проверки кода игра предложит дважды ввести новый пароль.

Если Hook включён, но секрет отсутствует или неверен, функция отклонит событие. Это намеренно: Auth не должен молча возвращаться к старому письму со ссылкой.

## Официальные материалы Supabase

- [Auth Hooks](https://supabase.com/docs/guides/auth/auth-hooks)
- [Send Email Hook](https://supabase.com/docs/guides/auth/auth-hooks/send-email-hook)
- [Custom Auth Emails with Resend](https://supabase.com/docs/guides/functions/examples/auth-send-email-hook-react-email-resend)
- [Email templates](https://supabase.com/docs/guides/auth/auth-email-templates)
- [Passwordless email OTP](https://supabase.com/docs/guides/auth/auth-email-passwordless)
