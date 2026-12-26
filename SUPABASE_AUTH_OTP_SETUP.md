# Supabase Auth: шестизначные коды для регистрации и сброса пароля

В клиентской части Multiverse Battle используются:
- регистрация: `auth.signUp()` → `auth.verifyOtp({ email, token, type: 'email' })`;
- сброс пароля: `auth.resetPasswordForEmail()` → `auth.verifyOtp({ email, token, type: 'recovery' })` → `auth.updateUser({ password })`.

Чтобы Supabase присылал именно код, а не ссылку, в панели проекта открой **Authentication → Email Templates** и замени содержимое двух шаблонов.

## Confirm sign up

Полностью замени шаблон подтверждения регистрации на:

```html
<h2>Подтверждение почты</h2>
<p>Код для регистрации в Multiverse Battle:</p>
<p style="font-size:28px;font-weight:700;letter-spacing:8px;">{{ .Token }}</p>
<p>Введи этот код в игре. Если ты не создавал аккаунт, проигнорируй письмо.</p>
```

## Reset password

Полностью замени шаблон восстановления пароля на:

```html
<h2>Сброс пароля</h2>
<p>Код для сброса пароля в Multiverse Battle:</p>
<p style="font-size:28px;font-weight:700;letter-spacing:8px;">{{ .Token }}</p>
<p>Если ты не запрашивал сброс пароля, просто проигнорируй письмо.</p>
```

В этих двух шаблонах не должно оставаться `{{ .ConfirmationURL }}` или ссылки подтверждения. Именно `{{ .Token }}` выводит шестизначный одноразовый код.

Дополнительно проверь в **Authentication → Sign In / Providers → Email**, что включено **Confirm email**. Если подтверждение выключено, Supabase создаёт сессию сразу и письмо с кодом регистрации не отправляется.

## Важное ограничение бесплатной отправки писем

Проект создан 10 октября 2026 года. По текущей документации Supabase, для проектов на Free, созданных начиная с 3 июня 2026 года, редактирование Auth email templates при использовании встроенного почтового сервиса недоступно. В таком случае сначала потребуется настроить собственный SMTP или Send Email Hook, либо использовать тариф, который позволяет редактировать шаблоны.

Функция `send-email`, уже существующая в проекте, отправляет игровые письма через Resend и сама по себе не подключена к Supabase Auth. Её нельзя считать обработчиком писем подтверждения или сброса без отдельного подключения Send Email Hook.

Официальные инструкции:
- https://supabase.com/docs/guides/auth/auth-email-templates
- https://supabase.com/docs/guides/auth/auth-email-passwordless
- https://supabase.com/docs/guides/auth/auth-hooks/send-email-hook
