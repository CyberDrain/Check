# Creating Detection Rules

All of Check's detection logic is defined in a single rules file, [`rules/detection-rules.json`](https://github.com/CyberDrain/Check/blob/main/rules/detection-rules.json). The file contains:

* **Trusted domain patterns**: Microsoft sign-in domains that are always trusted
* **Exclusion system**: domains that are never scanned
* **Phishing indicators**: patterns that detect malicious content, written as regex or as code-driven logic
* **Detection requirements**: elements that identify a Microsoft 365 sign-in page
* **Blocking rules**: conditions that block a page immediately
* **Rogue app detection**: detection of known malicious OAuth applications
* **Domain squatting**: settings for detecting look-alike domains

Each section has its own schema. You can create a custom rules file and host it anywhere public, such as your own fork of the Check repository or an Azure Blob. By default, Check downloads the CyberDrain rule set from the Check repository every 24 hours; the interval is configurable. A custom rules URL must be publicly reachable and return valid JSON that matches the schema.

{% hint style="info" %}
After you update rules or change the rules URL, reload any open tabs. Pages that are already open keep the rules they loaded with.
{% endhint %}

You can contribute to the CyberDrain rules through [the rules file on GitHub](https://github.com/CyberDrain/Check/blob/main/rules/detection-rules.json).

## Rule Configuration and Updates

Check loads its rules when the extension starts and keeps a copy in browser storage, so detection keeps working offline. When a page needs the rules and the stored copy is older than the update interval (24 hours by default), Check uses the stored copy for that page and downloads a fresh one in the background. The new rules apply to pages loaded after the download finishes. Clicking **Update Rules Now** on the **Detection Rules** settings page downloads them straight away.

### What a Downloaded File Must Contain

Check accepts a downloaded file only if it is a JSON object that contains at least one of the sections below, and every one of these sections it contains is the right type. A file that fails either check is rejected as a whole, so an error page or a malformed file never replaces good rules. Other top-level keys, such as `version`, `lastUpdated`, and `description`, are not checked.

| Must be a list | Must be an object |
| --- | --- |
| `trusted_login_patterns` | `exclusion_system` |
| `microsoft_domain_patterns` | `m365_detection_requirements` |
| `legitimate_discussion_domains` | `thresholds` |
| `blocking_rules` | `detection_settings` |
| `allow_rules` | `detection_logic` |
| `aad_detection_elements` | `rogue_apps_detection` |
| `required_elements` | `domain_squatting` |
| `rules` | |
| `phishing_indicators` | |
| `legitimate_patterns` | |
| `suspicious_behaviors` | |

For example, a file where `phishing_indicators` is an object instead of a list is rejected, even if every other section is correct. Check doesn't fill in sections a custom file leaves out from the CyberDrain rules, so include every section you want Check to use.

### When an Update Fails

If the rules URL can't be reached or returns a file Check rejects (for example during a GitHub outage, rate limiting, or a network problem), Check keeps using the last rules it downloaded successfully, even if they are older than the update interval. The rules bundled with the extension are used only when no rules have ever been downloaded.

After a failed download, Check waits at least five minutes before trying again, or the update interval if that is shorter. The wait carries on across browser restarts, so a broken URL doesn't trigger a download on every page load. When you click **Update Rules Now** and the download fails, the error message names the reason and says which rules are still in use.

## Exclusions

{% hint style="info" %}
For simple exclusions, use the **URL Allowlist** field on the [Detection Rules settings page](../settings/detection-rules.md#url-allowlist-regex-or-url-with-wildcards), which accepts wildcards and regex patterns. This section is for custom rules files.
{% endhint %}

To exclude domains from all scanning, add them to the `exclusion_system.domain_patterns` list:

```json
{
  "exclusion_system": {
    "domain_patterns": [
      "^https://[^/]*\\.yourdomain\\.com(/.*)?$",
      "^https://[^/]*\\.trusted-site\\.org(/.*)?$"
    ]
  }
}
```

### Pattern Format

Use regex patterns that match the full URL:

* `^https://`: must start with HTTPS
* `[^/]*`: matches any subdomain
* `\\.`: an escaped dot, matching a literal dot
* `(/.*)?$`: an optional path at the end

### Trusted Domains

Pages on these domains are treated as genuine Microsoft sign-in pages and show the valid page badge:

```json
"trusted_login_patterns": [
  "^https:\\/\\/login\\.microsoftonline\\.(com|us)$",
  "^https:\\/\\/login\\.microsoft\\.com$",
  "^https:\\/\\/([a-zA-Z0-9-]+\\.)?ciamlogin\\.com$"
]
```

Each pattern is matched against the page's origin only (the scheme and host, with no path or trailing slash), so end the pattern at the host with `$`. Blocking rules that use `require_non_trusted_host` also skip pages on these domains.

## Phishing Indicators

Check supports two kinds of phishing indicator:

1. **Regex-based indicators**: pattern matching with regular expressions
2. **Code-driven indicators**: logic built from structured operations

Phishing indicators run only on pages that contain Microsoft-related content, unless a `url_only` indicator matches first (see [Pattern Properties](#pattern-properties)).

### Regex-Based Indicators

Regex indicators test the pattern against the page source, then the visible page text, then the page URL:

```json
{
  "id": "custom_indicator_001",
  "pattern": "(?:suspicious-pattern-here)",
  "flags": "i",
  "severity": "high",
  "description": "Description of what this detects",
  "action": "block",
  "category": "custom_category",
  "confidence": 0.85
}
```

### Code-Driven Indicators

Code-driven indicators let you combine conditions without writing a complex regex. Set `code_driven` to `true` and define the logic in the `code_logic` object:

```json
{
  "id": "phi_example_code_driven",
  "code_driven": true,
  "code_logic": {
    "type": "all_of",
    "operations": [
      {
        "type": "substring_present",
        "values": ["microsoft", "office", "365"]
      },
      {
        "type": "substring_present",
        "values": ["password", "login"]
      }
    ]
  },
  "severity": "high",
  "description": "Microsoft branding with credential fields",
  "action": "warn",
  "category": "credential_harvesting",
  "confidence": 0.8
}
```

#### Code-Driven Logic Types

**1. `substring_present`**: checks whether any of the substrings are in the page

```json
{
  "type": "substring_present",
  "values": ["microsoft", "office", "365"]
}
```

**2. `substring_count`**: requires a minimum number of the substrings to be present

```json
{
  "type": "substring_count",
  "substrings": ["verify", "urgent", "suspended"],
  "min_count": 2
}
```

**3. `substring_proximity`**: the two words must appear near each other

```json
{
  "type": "substring_proximity",
  "word1": "urgent",
  "word2": "action",
  "max_distance": 500
}
```

**4. `multi_proximity`**: checks several word pairs

```json
{
  "type": "multi_proximity",
  "pairs": [
    {"words": ["verify", "account"], "max_distance": 50},
    {"words": ["suspended", "365"], "max_distance": 50},
    {"words": ["secure", "microsoft"], "max_distance": 50}
  ]
}
```

**5. `all_of`**: every operation must match

```json
{
  "type": "all_of",
  "operations": [
    {
      "type": "substring_present",
      "values": ["microsoft"]
    },
    {
      "type": "substring_present",
      "values": ["password"]
    }
  ]
}
```

**6. `any_of`**: at least one operation must match

```json
{
  "type": "any_of",
  "operations": [
    {
      "type": "substring_proximity",
      "word1": "urgent",
      "word2": "action",
      "max_distance": 500
    },
    {
      "type": "substring_proximity",
      "word1": "immediate",
      "word2": "attention",
      "max_distance": 500
    }
  ]
}
```

**7. `has_but_not`**: requires some keywords and prohibits others

```json
{
  "type": "has_but_not",
  "required": ["microsoft", "login"],
  "prohibited": [
    "sign in with microsoft",
    "sso",
    "oauth",
    "third party auth"
  ]
}
```

**8. `pattern_count`**: counts regex pattern matches

```json
{
  "type": "pattern_count",
  "patterns": ["<form[^>]*action"],
  "flags": "i",
  "min_count": 1
}
```

**9. `obfuscation_check`**: detects code obfuscation

```json
{
  "type": "obfuscation_check",
  "indicators": [
    "eval(atob(",
    "Function(atob(",
    "String.fromCharCode",
    "setInterval(eval("
  ],
  "min_matches": 2
}
```

**10. `form_action_check`**: validates where forms submit to

```json
{
  "type": "form_action_check",
  "required_domains": ["login.microsoftonline.com"]
}
```

**11. `resource_from_domain`**: verifies where resources are loaded from

```json
{
  "type": "resource_from_domain",
  "resource_type": "customcss",
  "allowed_domains": ["aadcdn.msftauthimages.net"],
  "invert": true
}
```

**12. `substring_or_regex`**: a fast substring check with a regex fallback

```json
{
  "type": "substring_or_regex",
  "substrings": ["atob(", "unescape(", "eval("],
  "regex": "(?:var|let|const)\\s+\\w+\\s*=\\s*(?:atob|unescape)\\([^)]+\\)",
  "flags": "i"
}
```

#### Complete Code-Driven Example

This rule from the CyberDrain rules file detects Microsoft branding combined with urgency tactics:

```json
{
  "id": "phi_004",
  "code_driven": true,
  "code_logic": {
    "type": "all_of",
    "operations": [
      {
        "type": "any_of",
        "operations": [
          {
            "type": "substring_proximity",
            "word1": "urgent",
            "word2": "action",
            "max_distance": 500
          },
          {
            "type": "substring_proximity",
            "word1": "immediate",
            "word2": "attention",
            "max_distance": 500
          },
          {
            "type": "substring_proximity",
            "word1": "act",
            "word2": "now",
            "max_distance": 500
          }
        ]
      },
      {
        "type": "substring_present",
        "values": ["microsoft", "office", "365"]
      }
    ]
  },
  "severity": "medium",
  "description": "Urgency tactics targeting Microsoft users",
  "action": "warn",
  "category": "social_engineering",
  "confidence": 0.65
}
```

The rule triggers when both of these are true:

1. Any of the urgency word pairs is found (urgent and action, immediate and attention, or act and now).
2. Microsoft branding keywords are present.

#### When to Use Code-Driven or Regex

Use code-driven logic when:

* You need to check several conditions together (AND or OR logic)
* Word proximity matters
* You want to exclude certain contexts
* Performance matters, because substring checks are faster than a complex regex
* You want rules that are easier to read and maintain

Use a regex when:

* You have a single, simple pattern to match
* You need complex character matching
* The pattern is already well tested as a regex

### Pattern Properties

* `id`: unique identifier for the rule
* `pattern`: regex tested against the page source, page text, and URL
* `flags`: regex flags, such as `i` for case-insensitive
* `severity`: `critical`, `high`, `medium`, or `low`
* `action`: `block` or `warn`
* `category`: grouping category for the rule
* `confidence`: confidence level from `0.0` to `1.0`
* `url_only`: set to `true` to also test `pattern` against the page URL before Check decides whether the page has Microsoft-related content. If a `url_only` indicator matches and has `critical` severity or the `block` action, Check runs the full set of phishing indicators even on a page with no Microsoft content. Use it for phishing kits that are recognisable from their URL alone. The indicator is still tested against the page source and text during the full run, so anchor the pattern to a URL (for example, start it with `^https?://`) to stop it matching page content. `url_only` applies to regex indicators only.

### Severity Levels

* **Critical** (25 points): threats that warrant immediate blocking
* **High** (15 points): serious threats that need attention
* **Medium** (10 points): moderate threats that produce warnings
* **Low** (5 points): minor suspicious indicators

### Context Requirements

`context_required` limits an indicator to pages that contain at least one of the listed words or phrases. Each entry is matched as plain text, ignoring case, against the page source and visible text. Entries are not regular expressions.

```json
{
  "id": "context_example",
  "pattern": "malicious-pattern",
  "context_required": ["microsoft", "office", "365", "password"]
}
```

## Microsoft 365 Sign-in Page Detection

Configure which elements identify a Microsoft 365 sign-in page:

```json
"m365_detection_requirements": {
  "primary_elements": [
    {
      "id": "custom_primary",
      "type": "source_content",
      "pattern": "your-pattern-here",
      "description": "Custom primary element",
      "weight": 3,
      "category": "primary"
    }
  ],
  "secondary_elements": [
    {
      "id": "custom_secondary",
      "type": "css_pattern",
      "patterns": ["css-pattern-here"],
      "description": "Custom secondary element",
      "weight": 1,
      "category": "secondary"
    }
  ]
}
```

### Element Types

* `source_content`: matches a single `pattern` against the page HTML source
* `css_pattern`: matches any of `patterns` against the page source and its stylesheets
* `url_pattern`: matches any of `patterns` against the URL
* `text_content`: matches any of `patterns` against the visible text
* `page_title`: matches any of `patterns` against the page title
* `meta_tag`: matches any of `patterns` against the content of the meta tag named in `attribute`, such as `description` or `og:title`
* `code_driven`: evaluates a `code_logic` object, using the same logic types as code-driven phishing indicators

All patterns are case-insensitive regular expressions.

## Blocking Rules

Blocking rules run on pages Check identifies as a Microsoft 365 sign-in page on a domain that isn't trusted. Rules are checked in order, and the first one that matches blocks the page. A rule with an unrecognised `type` is skipped.

```json
{
  "id": "form_post_not_microsoft",
  "type": "form_action_validation",
  "description": "Block the page if the credentials are not sent to Microsoft",
  "condition": {
    "form_selector": "form",
    "action_must_not_contain": "login.microsoftonline.com",
    "has_password_field": true
  },
  "action": "block",
  "severity": "critical"
}
```

### Blocking Rule Types

| Type | Blocks when | Condition fields |
| --- | --- | --- |
| `form_action_validation` | A form submits to an address that doesn't contain the given text | `form_selector` (defaults to `form`), `has_password_field` (only check forms with a password field), `action_must_not_contain` (the text the form's submit address must contain) |
| `resource_validation` | A resource whose address contains `resource_pattern` is loaded from somewhere other than `required_origin` | `resource_pattern`, `required_origin` (compared as plain text against the start of the resource address, not as a regex) |
| `css_spoofing_validation` | The page copies enough Microsoft styling and a form submits elsewhere | `css_indicators` (regex list), `minimum_css_matches` (defaults to 2), `has_credential_fields` (only check forms with an email or password field), `form_action_must_not_contain` (the text the form's submit address must contain) |
| `aitm_origin_validation` | Enough Microsoft sign-in markers appear on a page outside the trusted domains | `microsoft_source_markers` (regex list), `minimum_marker_matches` (defaults to 3), `require_credential_input` (defaults to `true`: the page must have a password or email field), `require_non_trusted_host` (defaults to `true`: skip pages matching `trusted_login_patterns`) |

Despite their names, `action_must_not_contain` and `form_action_must_not_contain` hold the text a legitimate form's submit address does contain. The rule blocks when a form's address doesn't contain it. A form with no submit address counts as submitting to the page itself.

`aitm_origin_validation` catches adversary-in-the-middle proxy kits and cloned pages that copy Microsoft's sign-in markup but don't use a standard form. Each entry in `microsoft_source_markers` is a case-insensitive regex tested against the page source.

## Rogue Apps Detection

Check detects known rogue OAuth applications that try to gain access to Microsoft 365 accounts. This feature:

* Downloads the latest list of malicious apps maintained by CyberDrain in [CIPP](https://github.com/CyberDrain/CIPP/blob/main/backend/Config/MaliciousApps.json)
* Updates every 12 hours by default
* Warns users when they meet a known malicious OAuth application
* Keeps a local copy for offline protection

Rogue apps detection is configured in the `rogue_apps_detection` section of the rules file. The CyberDrain rules use these values:

```json
"rogue_apps_detection": {
  "description": "Dynamic detection of known rogue OAuth applications",
  "enabled": true,
  "source_url": "https://raw.githubusercontent.com/CyberDrain/CIPP/refs/heads/main/backend/Config/MaliciousApps.json",
  "cache_duration": 86400000,
  "update_interval": 43200000,
  "detection_action": "warn",
  "severity": "high",
  "log_matches": true,
  "auto_update": true,
  "fallback_on_error": true
}
```

`cache_duration` and `update_interval` are in milliseconds: 24 hours and 12 hours respectively. A custom `source_url` must return the same format: a JSON object whose `applications` array holds entries with `appId`, `name`, `description`, `categories`, `tags`, and `references`. Every app on the list is treated as having been seen in attacks, so `severity` sets the risk Check reports for all of them.

## Domain Squatting

The `domain_squatting` section sets how Check detects look-alike domains of the domains you protect. Detection itself is turned on and off by the `domainSquatting.enabled` policy, not by the rules file. See [Domain Squatting Detection](../features/domain-squatting-detection.md) for how the feature works and how to set it up.

The CyberDrain rules use these values:

```json
"domain_squatting": {
  "description": "Domain squatting detection configuration to protect against typosquatting, homoglyphs, and combosquatting attacks",
  "action": "block",
  "deviation_threshold": 2,
  "algorithms": {
    "levenshtein": true,
    "homoglyph": true,
    "typosquat": true,
    "combosquat": true
  },
  "protected_domains": [],
  "severity": "high",
  "log_detections": true
}
```

| Field | What it does |
| --- | --- |
| `description` | A note describing the section. Check doesn't act on it. |
| `action` | What happens when a look-alike domain is found: `block`, `warn` (shows a warning banner), or `log` (records the detection without showing anything). |
| `deviation_threshold` | The largest number of character differences a domain can have from a protected domain and still be treated as a look-alike. Check also caps this by the length of the protected name: one difference for names of five to eight letters, two for nine to twelve, and so on. |
| `algorithms` | Turns each detection method on or off: `levenshtein` (character differences), `homoglyph` (look-alike characters), `typosquat` (typing mistakes), and `combosquat` (extra words added to the domain). |
| `protected_domains` | Domains to protect, in addition to those protected through policy or the URL allowlist. Empty in the CyberDrain rules. |
| `severity` | When `action` is `block`, the lowest detection severity that blocks the page. Detections below this severity show a warning instead. |
| `log_detections` | Included for completeness. Detections are recorded in Activity Logs whatever this value is. |

Check's own domain squatting settings take precedence over `action`, `deviation_threshold`, `algorithms`, and `log_detections`. Check supplies its own values for these unless a `domainSquatting` policy is deployed, so the rules file values apply only to settings a deployed `domainSquatting` policy leaves out. `protected_domains` and `severity` are not overridden in this way.

## Browser Console Testing

Use these functions in the browser console to test your rules:

```javascript
// Test detection patterns
testDetectionPatterns();

// Test phishing indicators
testPhishingIndicators();

// Check rules status
checkRulesStatus();

// Analyse the current page
analyzeCurrentPage();

// Manual phishing check
manualPhishingCheck();

// Re-run protection
rerunProtection();
```

These functions are available when the extension is loaded and debug logging is enabled. Open the browser's developer tools (F12) to use the console.
