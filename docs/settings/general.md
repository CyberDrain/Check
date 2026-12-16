---
description: This is where you control the main features of Check.
---

# General

The General section holds Check's core protection switches, reporting to CIPP, the generic webhook, and the notices Check shows you while you browse. Click **Save Settings** after making changes.

## Extension Settings

### Enable Page Blocking

Blocks access to detected phishing pages and shows a warning instead. This is on by default. Turning it off removes most of Check's protection, and also turns off **Block Device Code Sign-in** and **Block ClickFix Attacks**. Leave it on unless you are testing.

### Block Device Code Sign-in

Blocks the Microsoft device code sign-in page (microsoft.com/devicelogin). Attackers send users to this page with a code they generated, which signs the attacker in as the user. This is on by default. Leave it on unless your users sign in to devices or tools with device codes. See [Device Code and ClickFix Protection](../features/device-code-and-clickfix-protection.md).

### Block ClickFix Attacks

Blocks pages that copy a command to the clipboard and tell you to paste it into the Run dialog, File Explorer, or a terminal (ClickFix or fake CAPTCHA attacks). The copied command is replaced with a harmless warning. This is on by default. Leave it on. See [Device Code and ClickFix Protection](../features/device-code-and-clickfix-protection.md).

### Force Main Thread Phishing Processing

A troubleshooting setting. When it is on, Check runs its phishing scan of each page directly in the page instead of in the background, so the timings and logs it records are more accurate, but scanning may be slower. This is off by default. Leave it off unless you are investigating a detection problem, and turn it off again when you are done. It is not one of the settings your organisation can set through policy.

### Enable CIPP Reporting

Sends high and critical detections from Check to your CIPP server, so you can alert and report on what is happening on your endpoints. This is off by default. When you turn it on, fill in **CIPP Server URL** and **Tenant ID/Domain** below. You can follow reporting activity in [Activity Logs](activity-logs.md).

### CIPP Server URL

The base URL of your CIPP instance, for example `https://your-cipp-server.com`. Check uses it only while **Enable CIPP Reporting** is on, and sends nothing to CIPP while it is empty.

### Tenant ID/Domain

The tenant that CIPP files the alerts under, for multi-tenant environments. Enter either the tenant's primary domain, for example `contoso.onmicrosoft.com`, or its tenant GUID.

## Generic Webhook

Sends the events you choose to your own endpoint, such as a SIEM, a ticketing system, or an automation platform. Each event arrives as a JSON `POST` request. The payload for each event type is described in [Webhook System](../webhooks.md).

### Enable Generic Webhook

Turns the webhook on or off. This is off by default. Nothing is sent until it is on, **Webhook URL** is filled in, and at least one event type is selected.

### Webhook URL

The full URL of the endpoint that receives the events, for example `https://webhook.example.com/endpoint`. Use an HTTPS address, because the payloads include the page address, detection details, and the signed-in user's details where Check can read them.

### Event Types to Send

Choose which events go to the webhook. None are selected by default.

* **Detection Alerts**: a copy of each high or critical detection that Check reports to CIPP. Apart from device code and ClickFix blocks, these are only sent while **Enable CIPP Reporting** is on and **CIPP Server URL** is filled in.
* **False Positive Reports**: adds a **Report False Positive** button to the block page. When a user clicks it, Check sends a report that the page was blocked in error. The button only appears while the webhook is enabled, has a URL, and has this event selected.
* **Page Blocked**: sent each time Check blocks a page, including device code sign-in and ClickFix pages. Pages blocked for domain squatting send **Domain Squatting Detected** instead, so select both to receive every block.
* **Rogue App Detected**: sent when a Microsoft sign-in page is requesting access for a known malicious app.
* **Domain Squatting Detected**: sent when a site's domain imitates a protected domain, whether Check blocked the site, warned the user, or only logged it. Domain squatting detection is turned on in [Detection Rules](detection-rules.md); see [Domain Squatting Detection](../features/domain-squatting-detection.md).
* **Threat Detected**: sent when Check flags a page as suspicious.
* **Validation Events**: sent when a user visits a genuine Microsoft sign-in page.

## User Interface

### Show Notifications

Shows a short notice when Check blocks a page or finds something suspicious. This is on by default. Leave it on.

### Show Valid Page Badge

Shows a verification badge on genuine Microsoft 365 sign-in pages, so users can see the page is real. This is on by default.

### Valid Page Badge Timeout (seconds)

How long the valid page badge stays on screen before it closes on its own. Enter a whole number from `0` to `300`. The default is `5`. Set it to `0` to keep the badge on screen until the user closes it. Anything above `300` is saved as `300`, and an empty field goes back to `5`.

{% hint style="warning" %}
When your organisation manages Check through policy, the **General**, **Detection Rules** and **Branding** sections are hidden, and the page header shows **Managed by Policy**. Your IT department sets these options for you.
{% endhint %}
