# Webhook System

Check can send security events to an endpoint you run, such as a SIEM, a ticketing system, or an automation platform. This page covers the policy settings, the payload each event type sends, and the HTTP headers on every request. Users can also configure the webhook on the [General](settings/general.md) settings page.

## Configuration

Configure a single generic webhook that receives the event types you list:

```json
{
  "genericWebhook": {
    "enabled": true,
    "url": "https://webhook.example.com/endpoint",
    "events": [
      "detection_alert",
      "false_positive_report",
      "page_blocked",
      "rogue_app_detected",
      "domain_squatting_detected",
      "threat_detected",
      "validation_event"
    ]
  }
}
```

| Key | Default | Description |
| --- | --- | --- |
| `genericWebhook.enabled` | `false` | Turns the webhook on. |
| `genericWebhook.url` | empty | The endpoint that receives each event as a JSON `POST` request. |
| `genericWebhook.events` | empty | The event types to send. Nothing is sent for a type that is not listed. |

CIPP reporting uses its own settings:

```json
{
  "enableCippReporting": true,
  "cippServerUrl": "https://cipp-server.com",
  "cippTenantId": "tenant-id"
}
```

## Unified Webhook Schema

Most payloads follow this structure. The `data` object differs by event type, as shown under [Webhook Types](#webhook-types). The `domain_squatting_detected` event does not use the shared `data` fields; see its own section.

```json
{
  "version": "1.0",
  "type": "<event_type>",
  "timestamp": "2025-11-05T22:00:00.000Z",
  "source": "Check Extension",
  "extensionVersion": "1.4.0",
  "user": {
    "email": "user@contoso.com",
    "id": "profile-user-id",
    "accountType": "unknown",
    "provider": "unknown",
    "isManaged": false,
    "profileId": "profile-id"
  },
  "data": {
    "url": "https[:]//example.com",
    "severity": "high|medium|low|critical|info",
    "score": 0,
    "threshold": 85,
    "reason": "Description of event",
    "detectionMethod": "rules_engine|rogue_app_detection|etc",
    "rule": "rule-id",
    "ruleDescription": "Rule description",
    "category": "phishing|oauth_threat|validation|etc",
    "context": {
      "referrer": null,
      "pageTitle": null,
      "domain": null,
      "redirectTo": null
    }
  }
}
```

The `user` block is included when Check can read the signed-in browser profile, and is left out otherwise. Its fields are `null` or `unknown` where the browser does not provide them.

Addresses of blocked and detected pages are usually defanged: every colon is replaced with `[:]`, so `https://example.com` arrives as `https[:]//example.com`.

## Webhook Types

### detection_alert

High and critical detections that Check also reports to CIPP. Apart from device code and ClickFix blocks, these are only sent while CIPP reporting is enabled and a CIPP server URL is set.

```json
{
  "version": "1.0",
  "type": "detection_alert",
  "timestamp": "2025-11-05T22:00:00.000Z",
  "source": "Check Extension",
  "extensionVersion": "1.4.0",
  "data": {
    "url": "https[:]//phishing-site.example.com",
    "severity": "high",
    "score": 15,
    "threshold": 85,
    "reason": "Multiple phishing indicators detected",
    "detectionMethod": "rules_engine",
    "rule": "rule-1",
    "ruleDescription": "Form posts to non-Microsoft domain",
    "category": "phishing",
    "confidence": 0.9,
    "matchedRules": ["rule-1", "rule-2"],
    "context": {
      "referrer": "https://email-client.com",
      "pageTitle": "Microsoft Login",
      "domain": "phishing-site.example.com",
      "redirectTo": null
    }
  }
}
```

### false_positive_report

Sent when a user clicks **Report False Positive** on the block page. The button only appears while the webhook is enabled, has a URL, and lists `false_positive_report` in its events. If the endpoint does not answer with a success status, the button shows a failure message to the user.

```json
{
  "version": "1.0",
  "type": "false_positive_report",
  "timestamp": "2025-11-05T22:00:00.000Z",
  "source": "Check Extension",
  "extensionVersion": "1.4.0",
  "user": {
    "email": "user@contoso.com",
    "id": "profile-user-id",
    "accountType": "unknown",
    "provider": "unknown",
    "isManaged": false,
    "profileId": "profile-id"
  },
  "data": {
    "url": "https[:]//legitimate-site.example.com/login",
    "severity": "info",
    "reason": "This website looks like it has tried to steal your login credentials, to prevent you from logging in we've blocked access.",
    "reportTimestamp": "2025-11-05T22:00:00.000Z",
    "userAgent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    "browserInfo": {
      "platform": "Win32",
      "language": "en-GB",
      "vendor": "Google Inc.",
      "cookiesEnabled": true,
      "onLine": true
    },
    "screenResolution": {
      "width": 1920,
      "height": 1080,
      "availWidth": 1920,
      "availHeight": 1040,
      "colorDepth": 24
    },
    "detectionDetails": {
      "url": "https://legitimate-site.example.com/login",
      "reason": "Multiple phishing indicators detected",
      "score": 42,
      "threshold": 50
    },
    "userComments": null,
    "context": {
      "referrer": null,
      "pageTitle": null,
      "domain": null
    }
  }
}
```

| Field | Description |
| --- | --- |
| `url` | The blocked address as shown on the block page: defanged, and cut to 80 characters (ending in `...`) when longer. |
| `reason` | The reason shown to the user on the block page. |
| `reportTimestamp` | When the user clicked **Report False Positive**. |
| `userAgent` | The browser's full user agent string. |
| `browserInfo` | The browser's platform, language, vendor, whether cookies are enabled, and whether it is online. |
| `screenResolution` | Screen width and height, the space available outside taskbars, and colour depth, in pixels and bits. |
| `detectionDetails` | The detection details passed to the block page. The `url`, not defanged, and the `reason` are usually present; the other fields, such as `score`, `threshold`, `rule`, or `pageTitle`, depend on the detection that blocked the page. |
| `userComments` | Always `null`. The block page does not collect comments. |

### page_blocked

Sent each time Check blocks a page, including device code sign-in and ClickFix pages. A page blocked by domain squatting detection sends [`domain_squatting_detected`](#domain_squatting_detected) instead, so subscribe to both events to receive every block.

```json
{
  "version": "1.0",
  "type": "page_blocked",
  "timestamp": "2025-11-05T22:00:00.000Z",
  "source": "Check Extension",
  "extensionVersion": "1.4.0",
  "data": {
    "url": "https[:]//malicious-site.example.com",
    "severity": "critical",
    "score": 0,
    "threshold": 85,
    "reason": "Phishing attempt detected",
    "detectionMethod": "rules_engine",
    "rule": "critical-rule-id",
    "ruleDescription": "Critical phishing indicator detected",
    "category": "phishing",
    "action": "blocked",
    "matchedRules": [
      {
        "id": "critical-rule-id",
        "description": "Critical phishing indicator detected",
        "severity": "critical"
      }
    ],
    "context": {
      "referrer": null,
      "pageTitle": "Fake Login",
      "domain": "malicious-site.example.com",
      "redirectTo": null
    }
  }
}
```

### rogue_app_detected

Sent when a Microsoft sign-in page is requesting access for a known malicious OAuth application.

```json
{
  "version": "1.0",
  "type": "rogue_app_detected",
  "timestamp": "2025-11-05T22:00:00.000Z",
  "source": "Check Extension",
  "extensionVersion": "1.4.0",
  "data": {
    "url": "https[:]//login.microsoftonline.com/...",
    "severity": "critical",
    "reason": "Rogue OAuth application detected",
    "detectionMethod": "rogue_app_detection",
    "category": "oauth_threat",
    "clientId": "app-client-id",
    "appName": "Suspicious App",
    "appInfo": {
      "description": "Known malicious OAuth application",
      "tags": ["Mailbox exfiltration"],
      "references": ["https://..."],
      "risk": "high"
    },
    "context": {
      "referrer": null,
      "pageTitle": null,
      "domain": null,
      "redirectTo": "malicious-redirect.com",
      "isLocalhost": false,
      "isPrivateIP": false
    }
  }
}
```

`appInfo` comes from the malicious apps list Check downloads. `tags` holds the app's categories and tags from that list, and `risk` is the `severity` set for rogue apps detection in the detection rules, so it is the same for every app.

### domain_squatting_detected

Sent when domain squatting detection finds that a site's domain imitates a protected domain, whatever Check then did: blocked the page, warned the user, or only logged it. Domain squatting detection must be enabled; see [Domain Squatting Detection](features/domain-squatting-detection.md).

Unlike the other event types, the `data` object carries the detection as Check found it, without the shared `detectionMethod`, `category`, or `context` fields.

```json
{
  "version": "1.0",
  "type": "domain_squatting_detected",
  "timestamp": "2025-11-05T22:00:00.000Z",
  "source": "Check Extension",
  "extensionVersion": "1.4.0",
  "user": {
    "email": "user@contoso.com",
    "id": "profile-user-id",
    "accountType": "unknown",
    "provider": "unknown",
    "isManaged": false,
    "profileId": "profile-id"
  },
  "data": {
    "url": "https[:]//micros0ft.com/login",
    "testDomain": "micros0ft.com",
    "protectedDomain": "microsoft.com",
    "techniques": [
      {
        "technique": "levenshtein",
        "description": "Domain differs by 1 character(s) from protected domain"
      },
      {
        "technique": "homoglyph",
        "description": "Domain uses confusable characters (homoglyphs) to mimic protected domain"
      }
    ],
    "severity": "critical",
    "confidence": 0.825,
    "action": "blocked",
    "reason": "Domain squatting detected: Domain differs by 1 character(s) from protected domain; Domain uses confusable characters (homoglyphs) to mimic protected domain"
  }
}
```

| Field | Description |
| --- | --- |
| `url` | The defanged address of the page. |
| `testDomain` | The domain of the page that was checked. |
| `protectedDomain` | The protected domain it imitates. |
| `techniques` | Each technique that matched, with its `technique` name (`levenshtein`, `homoglyph`, `typosquat`, or `combosquat`) and a description. |
| `severity` | `critical`, `high`, `medium`, or `low`, from the strongest matching technique. |
| `confidence` | A value from `0` to `0.99`. Matching more than one technique raises it. |
| `action` | What Check did: `blocked`, `warned`, or `logged`. |
| `reason` | The descriptions of the matching techniques, joined into one sentence. |

High and critical detections, and any detection that ends in a block, are also sent as a `detection_alert` while CIPP reporting is enabled and a CIPP server URL is set.

### threat_detected

Sent when Check flags a page as suspicious.

```json
{
  "version": "1.0",
  "type": "threat_detected",
  "timestamp": "2025-11-05T22:00:00.000Z",
  "source": "Check Extension",
  "extensionVersion": "1.4.0",
  "data": {
    "url": "https://suspicious-site.example.com",
    "severity": "medium",
    "score": 50,
    "threshold": 85,
    "reason": "Suspicious content detected",
    "detectionMethod": "content_analysis",
    "rule": null,
    "category": "credential_harvesting",
    "confidence": 0.75,
    "indicators": ["fake-login-form", "typosquatting"],
    "matchedRules": ["rule-a", "rule-b"],
    "context": {
      "referrer": null,
      "pageTitle": "Login",
      "domain": "suspicious-site.example.com",
      "redirectTo": null
    }
  }
}
```

### validation_event

Sent when a user visits a genuine Microsoft sign-in page.

```json
{
  "version": "1.0",
  "type": "validation_event",
  "timestamp": "2025-11-05T22:00:00.000Z",
  "source": "Check Extension",
  "extensionVersion": "1.4.0",
  "data": {
    "url": "https://login.microsoftonline.com",
    "severity": "info",
    "reason": "Legitimate domain validated",
    "detectionMethod": "domain_validation",
    "category": "validation",
    "result": "legitimate",
    "confidence": 1.0,
    "context": {
      "referrer": null,
      "pageTitle": null,
      "domain": "login.microsoftonline.com",
      "redirectTo": null
    }
  }
}
```

## HTTP Headers

All webhook requests include:

```
Content-Type: application/json
User-Agent: Check/{version}
X-Webhook-Type: {webhook-type}
X-Webhook-Version: 1.0
```

Your endpoint should accept `POST` requests with a JSON body and answer with a `2xx` status. Any other status counts as a failed delivery. Use an HTTPS endpoint, because payloads carry page addresses, detection details, and user details.
