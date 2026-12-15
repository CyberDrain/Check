---
description: Warn about or block look-alike domains that imitate the domains you protect.
---

# Domain Squatting Detection

Domain squatting detection warns about or blocks websites whose address imitates a domain you want to protect, such as your own company's domain or your clients' domains. Attackers register these look-alike domains to host fake sign-in pages and steal credentials. Detection is turned off by default.

## What Domain Squatting Is

Domain squatting (sometimes called typosquatting) is registering a website address that is deliberately close to a legitimate one, so that a user glancing at the address bar does not notice the difference. For example, for `contoso.com`:

- `cont0so.com` uses a zero instead of the letter "o"
- `contsoo.com` swaps two letters
- `login-contoso.com` adds a word to the real name

## How Check Protects You

When detection is on, Check compares the address of every page you open with each protected domain. It compares only the name itself, ignoring subdomains and the ending: `contoso.net` and `mail.contoso.com` count as the real `contoso`, not as look-alikes. Pages on your URL Allowlist and on Microsoft's own domains are not checked.

Check uses four detection methods. Each can be turned off by policy.

### Character Differences

Flags names that are one or two characters away from a protected name, such as `microsft.com` (a missing letter) or `micorsoft.com` (two letters swapped). Shorter names allow fewer differences: one for names of five to eight letters, two for names of nine to twelve letters, and so on, never more than the deviation threshold set by policy.

### Look-Alike Characters

Flags names that use characters from other alphabets that look the same as ordinary letters, such as a Cyrillic "о" in place of a Latin "o".

### Typing Mistakes

Flags names that match a common typing slip on a protected name:

- `micrisoft.com`: a neighbouring key pressed instead of the right one
- `microssoft.com`: a letter typed twice
- `microsft.com`: a letter left out
- `microosft.com`: two neighbouring letters swapped

### Added Words

Flags names that add words to a protected name, such as `secure-microsoft.com`, `microsoft-auth.com`, or `login-microsoft-verify.com`. A name joined to another word without a hyphen, such as `microsoftlogin.com`, is flagged only when the added part contains a word attackers commonly use, such as `login`, `secure`, `verify`, `account`, `support`, `auth`, `signin`, or `portal`. This keeps a brand's own names, such as `googleusercontent.com` for `google.com`, from being flagged.

### Short Names

Names shorter than five letters (such as `om.nl` or `bbc.com`) are only checked for look-alike characters and for being a separate word in a longer name, such as `bbc-login.com`. Character difference and typing mistake checks on names this short flag too many genuine sites.

## Which Domains Are Protected

The default rules protect no domains, so detection does nothing until you choose what to protect. Check protects:

- **Protected domains** set by policy: the domains you want protected, such as your own and your clients' domains. When this list is set, it replaces the URL Allowlist domains.
- **Your URL Allowlist**: when no protected domains are set by policy, Check protects the domains in your [URL Allowlist](../settings/detection-rules.md#url-allowlist-regex-or-url-with-wildcards) instead. Wildcard entries such as `https://*.contoso.com/*` protect `contoso.com`.
- **Domains in a custom rules file**: domains listed in the `domain_squatting` section of a custom rules file are always protected, alongside either of the above.

{% hint style="warning" %}
If no protected domains are set, allowlisting a third-party site to stop a false positive also makes that site a protected domain, so sites that look like it start being flagged. Set protected domains by policy so the URL Allowlist only controls which sites are skipped.
{% endhint %}

## What the User Sees

What happens on a detection depends on the action set by policy (`block` by default), the **Enable Page Blocking** setting, and the **Show Notifications** setting:

| Action | Enable Page Blocking on | Enable Page Blocking off |
| --- | --- | --- |
| `block`, strong match | The Check block page, explaining which protected domain the site imitates | A warning banner, if **Show Notifications** is on |
| `block`, weaker match | A warning banner, if **Show Notifications** is on | A warning banner, if **Show Notifications** is on |
| `warn` | A warning banner, if **Show Notifications** is on | A warning banner, if **Show Notifications** is on |
| `log` | Nothing | Nothing |

A strong match is one Check is highly confident of, such as a name that reads exactly as the protected name once look-alike characters are replaced, a typing mistake, or a common attacker word added to the name. A weaker match, such as a name that is a character or two off without matching a typing slip, or an added word that is not a common attacker word, shows the warning banner instead of blocking. The banner reads **Suspicious Domain Detected** and names the protected domain the site resembles, but the page stays usable.

With every action, including `log`, the detection is recorded in Activity Logs and sent to CIPP and your webhook as described in [Alerts and Reporting](#alerts-and-reporting).

## Turning Detection On

### On a single computer

If the extension is not managed by your organisation, open the Check options page and go to **Detection Rules**. Turn on **Enable Domain Squatting Detection**, add the domains you want protected to the **URL Allowlist (Regex or URL with wildcards)** box, and click **Save Settings**. The other domain squatting options can only be set by policy.

### Through policy

When Check is deployed by policy, the **Detection Rules** section is hidden on the options page and your IT team sets domain squatting detection for you.

## Policy Settings

All domain squatting policy settings sit inside one `domainSquatting` object:

| Policy key | What it does | Default |
| --- | --- | --- |
| `domainSquatting.enabled` | Turns detection on or off | `false` |
| `domainSquatting.protectedDomains` | List of domains to protect, such as `contoso.com`. When set, replaces the URL Allowlist domains | Empty |
| `domainSquatting.Action` | What happens on a detection: `block`, `warn`, or `log` (see [What the User Sees](#what-the-user-sees)). Note the capital "A" | `block` |
| `domainSquatting.deviationThreshold` | The most character differences a name can have and still be flagged, from `1` to `5`. Lower values flag fewer look-alikes | `2` |
| `domainSquatting.algorithms.levenshtein` | Character differences check | `true` |
| `domainSquatting.algorithms.homoglyph` | Look-alike characters check | `true` |
| `domainSquatting.algorithms.typosquat` | Typing mistakes check | `true` |
| `domainSquatting.algorithms.combosquat` | Added words check | `true` |
| `domainSquatting.logDetections` | Accepted for recording detections in Activity Logs. Detections are recorded whatever its value | `true` |

A complete example, as it appears in a JSON policy file:

```json
{
  "domainSquatting": {
    "enabled": true,
    "protectedDomains": ["contoso.com", "fabrikam.com"],
    "Action": "block",
    "deviationThreshold": 2,
    "algorithms": {
      "levenshtein": true,
      "homoglyph": true,
      "typosquat": true,
      "combosquat": true
    },
    "logDetections": true
  }
}
```

The deployment templates set `enabled` and `protectedDomains`:

| Template | Where to set them |
| --- | --- |
| Group Policy (ADMX) | **Enable domain squatting detection** and **Domain squatting protected domains**, with separate Chrome policies |
| Windows deployment script | `$domainSquattingEnabled` (`1` to turn on) and `$protectedDomains`, for example `@("contoso.com", "fabrikam.com")` |
| macOS configuration profile | `domainSquatting` > `enabled` and `protectedDomains` |
| macOS and Linux managed policy files for Chrome and Edge | `domainSquatting` > `enabled` and `protectedDomains` |
| Firefox `policies.json` | `domainSquatting` > `enabled` and `protectedDomains` |

To set `Action`, `deviationThreshold`, `algorithms`, or `logDetections`, add them to the same `domainSquatting` object in your policy. Any key you leave out uses the default in the table above. See the [Chrome/Edge](../deployment/chrome-edge-deployment-instructions/README.md) and [Firefox](../deployment/firefox-deployment.md) deployment guides.

### Custom rules file

A custom rules file can also carry a `domain_squatting` section with `protected_domains`, `action`, `deviation_threshold`, and `algorithms`. Policy settings take precedence over the rules file, and detection is only turned on by the setting or policy, never by the rules file. See [Creating Detection Rules](../advanced/creating-detection-rules.md).

## Alerts and Reporting

Every detection, whether blocked, warned, or logged, is reported through Check's existing monitoring:

- **Activity Logs**: each detection is recorded with the action taken.
- **CIPP**: when CIPP reporting is enabled, detections are sent to CIPP as `domain_squatting_detected` if Check rated them high or critical, or if the page was blocked.
- **Webhooks**: when the generic webhook is enabled, detections are sent as `domain_squatting_detected` events if **Domain Squatting Detected** is selected in the webhook's event types (`domain_squatting_detected` in the `genericWebhook.events` policy). See [Webhooks](../webhooks.md).

## Troubleshooting

<details>

<summary>Check blocked or warned about a site I trust</summary>

1. Add the site to your **URL Allowlist** on the **Detection Rules** page. Add the whole host (`https://example.com/*`) rather than a single page, so every page on the site is skipped.
2. If protected domains are not set by policy, set them. Otherwise the allowlisted site becomes protected too, and sites that look like it start being flagged.
3. If your organisation manages Check, ask your IT team to make these changes.

</details>

<details>

<summary>Domain squatting detection never triggers</summary>

1. Check that detection is turned on: **Enable Domain Squatting Detection** on the **Detection Rules** page, or `domainSquatting.enabled` set to `true` by policy.
2. Check that at least one domain is protected. The default rules protect none, so with no protected domains and an empty URL Allowlist, nothing is checked.
3. Check that the action is not `log`, which records detections in Activity Logs without showing anything to the user.

</details>

<details>

<summary>I can't find the domain squatting settings</summary>

Your IT team manages Check through policy, which hides the **Detection Rules** section. Contact them if you need a change.

</details>

## Related Documentation

- [Detection Rules](../settings/detection-rules.md): configure your URL Allowlist
- [General](../settings/general.md): **Enable Page Blocking**, **Show Notifications**, and CIPP reporting
- [Webhooks](../webhooks.md): webhook events and payloads
- [Chrome and Edge deployment](../deployment/chrome-edge-deployment-instructions/README.md): deploy Check across your organisation
- [Creating Detection Rules](../advanced/creating-detection-rules.md): custom rules files
