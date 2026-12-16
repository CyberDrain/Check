# Detection Rules

Check uses a regularly updated set of detection rules to recognise fake Microsoft sign-in pages. Think of them like antivirus definitions: they need to stay current to protect against new threats. Most users can leave these settings at their defaults.

## Detection Configuration

### Config URL

Sets the address Check downloads its detection rules from. Leave this field empty to use the default CyberDrain rules. If your organisation provides custom detection rules, enter the full HTTPS address here, for example `https://your-company.com/custom-rules.json`. Custom rules, including allowlists, can be created using the [Creating Detection Rules](../advanced/creating-detection-rules.md "mention") guide.

For most users:

1. Leave **Config URL** empty or at its default.
2. Leave **Update Interval (hours)** at 24.
3. Click **Save Settings**.

### Update Interval (hours)

Controls how often Check downloads updated detection rules. The default is 24 hours, and the field accepts values from 1 to 168 hours. Set the interval to suit your security requirements:

* High-security environments: 6 to 12 hours
* Standard environments: 24 hours
* Limited bandwidth: 48 to 72 hours

### URL Allowlist (Regex or URL with wildcards)

{% hint style="info" %}
**Need to allowlist a phishing training service?**

MSPs and IT departments commonly need to exclude phishing training platforms (such as KnowBe4 or Proofpoint) from detection. See [Creating Detection Rules](../advanced/creating-detection-rules.md#exclusions) for the technical details.
{% endhint %}

Excludes the sites you add from phishing detection. Use it for internal company sites or trusted third-party services that might otherwise be flagged by mistake. Your patterns are added to the default CyberDrain exclusions rather than replacing them, so you keep the baseline coverage.

The allowlist does two jobs:

1. **Prevents false positives:** sites you add are not flagged as phishing.
2. **Domain squatting protection:** the domains in your allowlist are protected against typosquatting, look-alike characters, and other domain squatting attacks when [Enable Domain Squatting Detection](#enable-domain-squatting-detection) is turned on.

For example, adding `https://yourcompany.com/*` both allows that site and protects against fake domains such as `your-company.com` or `y0urcompany.com`. Check compares the name without its ending, so `yourcompany.net` is not treated as a look-alike. Learn more about [Domain Squatting Detection](../features/domain-squatting-detection.md).

Enter one pattern per line. You can use:

* **Simple URLs with wildcards:** `https://google.com/*` or `https://*.microsoft.com/*`
* **Advanced regex patterns:** `^https://trusted\.example\.com/.*`

A pattern that is only a site address, such as `https://example.com` or `https://example.com/`, also allows every page on that exact host. A pattern with a path and no trailing `*`, such as `https://example.com/login`, allows only that exact address.

Copy-paste examples, based on the default exclusions:

```
https://*.google.com/*
https://*.auth0.com/*
https://*.amazon.com/*
https://*.facebook.com/*
https://training.your-company.com/*
https://*.internal-domain.com/*
```

### Enable Domain Squatting Detection

Turns on detection of typosquatting, look-alike (homoglyph) characters, and combosquatting, where an attacker registers a domain that imitates one you trust. The domains it protects come from the detection rules and from your **URL Allowlist (Regex or URL with wildcards)**. This setting is off by default. Turn it on if you have added your own domains to the allowlist and want look-alikes of them caught. See [Domain Squatting Detection](../features/domain-squatting-detection.md) for how it works.

### Update Rules Now

Downloads the latest detection rules straight away instead of waiting for the next scheduled update. Use it when:

* you have heard about a new phishing campaign
* Check is not detecting a threat it should
* your IT department asks you to update the rules

The button shows **Updating...** while it works. When the download succeeds, you see **Detection rules updated successfully** and the **Configuration Overview** refreshes. If it fails, you see a message starting **Failed to update detection rules** that says whether Check is still using the rules it last downloaded or the rules built into the extension. Either way, protection continues while you fix the problem.

## Configuration Overview

Shows a read-only view of the detection rules Check is using. By default the rules appear as collapsible sections. **Basic Information** is open and shows the rules **Version**, **Last Updated** date, and **Description**. Depending on what the rules file contains, further sections cover **Detection Thresholds**, **Domain Squatting Detection**, **Rogue Apps Detection**, **Phishing Indicators**, **Microsoft 365 Detection Requirements**, **Exclusion System**, and **Configuration Statistics**.

* Click a section heading to open or close it.
* Click **Expand All** to open every section. The button then reads **Collapse All**, which closes them again.
* Click **Show Raw JSON** to see the complete detection rules file exactly as Check is using it. This is useful for advanced users and troubleshooting. Click **Show Formatted** to return to the sections.

If you see problems:

* The **Last Updated** date is very old: click **Update Rules Now**.
* The overview shows **Failed to load configuration**: reload the options page, then contact your IT department or support if it persists.

## Troubleshooting Rule Updates

### Rules will not update

If an update fails, Check keeps using the last rules it downloaded successfully and tries again later, so you stay protected with the most recent rules it has.

1. Check your internet connection.
2. Click **Update Rules Now** again.
3. If you use a custom **Config URL**, check that the address is correct.
4. Contact your IT department if the problem persists.

### Extension seems slow after a rule update

1. Wait 5 to 10 minutes for the new rules to load fully.
2. Restart your browser.
3. If it is still slow, update the rules again.

## Rule Playground (Beta)

{% hint style="warning" %}
The Rule Playground is in beta. It cannot fully simulate some complex rule types, so its results may not match the extension's behaviour exactly.
{% endhint %}

Lets you prototype and test detection rules locally. Nothing you do here is saved to the extension unless you update the rules file yourself.

### Setting up candidate rules

Enter your rules in **Candidate Rules JSON**. There are two ways to build them:

1. Click **Load Current** to pull in the detection rules the browser is using. Test them as they are, or add and edit rules until you have the candidate rules you want to test.
2. Paste your own candidate rules: an array of rules, or an object with a `phishing_indicators` or `rules` array, such as a detection rules file or part of one. A single rule on its own is not tested, so wrap it in an array: `[ { ... } ]`. Use the default detection rules file as a guide to the structure.

Three tools help you review your JSON:

* [**Validate**](detection-rules.md#understanding-the-validation-tool)
* [**Sanitize**](detection-rules.md#understanding-the-sanitise-tool)
* **Copy**: copies the current JSON to your clipboard, so you can paste it into the editor of your choice or use it in a pull request on GitHub if you are contributing back to the project.

#### Understanding the validation tool

What it checks:

1. JSON validity
   * Tries to read the text as JSON. If that fails, it shows "Invalid JSON: \<error>" and stops.
2. Overall shape, which must be one of:
   * an array of rule objects
   * an object with a `rules` array
   * a single rule object that has both `id` and `type`
   * If none match, it reports "JSON does not look like rule(s) array or object with 'rules'."
3. For each rule, it inspects only these fields:
   * `id`: if missing, it reports "Rule missing 'id'"
   * `type`: if missing, it reports "Rule \<id or (unknown)> missing 'type'"
   * `weight`: if present but not a number, it reports "Rule \<id> weight should be number"
   * `description`: if missing, it suggests "Rule \<id> missing description (optional but recommended)"
4. Output:
   * Issues (blocking problems), if any
   * Suggestions (non-blocking), if any
   * "No blocking validation issues found." if there are no issues
   * The results appear in a panel. Your JSON is not changed.

What Validate does not do:

* check that regular expressions are correct
* check that severity, action, or pattern values make sense
* add or remove fields
* reformat or reorder anything
* merge your rules with the rules stored in the extension

#### Understanding the sanitise tool

**Sanitize** only tidies whitespace, indentation, and line structure.

It does not change:

* field names, values, or types
* the order of object properties
* the order of arrays
* missing required fields (`id`, `type`, and so on)
* invalid logic or patterns

It does not check anything beyond whether the text is valid JSON.

### Testing your rules

Once you have your candidate rules, enter a **Test URL** and paste the page's HTML into **Sample HTML (will not fetch live)**. You must copy the HTML yourself because the playground does not fetch it from the live site. The URL is used when the rules are evaluated. Click **Test Rules** to run the test, or **Clear** to start again.

### Reading the test results

The results appear below **Test Rules**:

* **Decision & Summary**: a high-level overview of the result, including whether the page would be allowed, warned about, or blocked.
* **Threats**: the rules that found threats in the sample HTML, with a snippet of the HTML that triggered each detection.
* **Unsupported Features**: the features the playground could not check because those rules are too complex to simulate.
* **Raw JSON**: the raw output of the playground's evaluation of the sample HTML.

{% hint style="warning" %}
When your organisation manages Check through policy, the **General**, **Detection Rules** and **Branding** sections are hidden, and the page header shows **Managed by Policy**. Your IT department sets these options for you. You can still download the latest rules with the **Update Rules Now** button on the **Enterprise Managed** notice at the top of the options page.
{% endhint %}
