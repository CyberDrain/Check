# Activity Logs

The Activity Logs section lists what Check has detected, warned about, and blocked in this browser. Use it to confirm Check is working, to find out why a page was blocked, and to collect details for support.

## Logging Options

### Developer Mode (enables debug logging)

Records much more detail: every page Check scans, genuine Microsoft sign-in pages it recognises, and internal debug messages, as well as the extra console output shown in the browser's developer tools. Without it, the log holds only security events such as threats, warnings, and blocks. Off by default. Turn it on only while troubleshooting or working with support, then turn it off again, because the extra entries fill the log quickly. Click **Save Settings** to apply the change.

### Simulate Enterprise Policy Mode (Dev Only)

Shows the options page as a user would see it with Check managed by policy, using a set of sample policies. Useful when testing a policy deployment or preparing screenshots of what users will see. This option appears only in development copies of Check loaded through **Load unpacked**; it is hidden in copies installed from a browser store. Clear it to return to your own settings.

## Log Controls

* **Refresh** reloads the list to include the latest activity.
* **Clear Logs** permanently deletes every log entry after you confirm. This cannot be undone.
* **Export Logs** downloads every log entry as a JSON file named `check-logs-` followed by the date, for example `check-logs-2026-01-15.json`. Send this file to support when reporting a problem.

## Reading Your Logs <a href="#reading-your-logs" id="reading-your-logs"></a>

The newest 100 entries are listed, most recent first. Each row shows:

* **Timestamp**: when the event happened.
* **Event Type**: what kind of activity it was, for example **Threat Blocked** or **Page Scanned**.
* **URL/Domain**: the site involved. Addresses of threats are defanged, with `[.]` and `[:]` in place of dots and colons, so they cannot be opened by accident.
* **Threat Level**: how dangerous the page was: `NONE`, `LOW`, `MEDIUM`, `HIGH`, or `CRITICAL`.
* **Action Taken**: what Check did, for example `BLOCKED`, `WARNED`, or `ALLOWED`.
* **Details**: a summary of what happened.

Click a row to expand it and see the full details of the event, including the reasons behind its threat level.

### Understanding Common Log Entries <a href="#understanding-common-log-entries" id="understanding-common-log-entries"></a>

**Threat Blocked** with threat level `HIGH` or `CRITICAL`: Check found a dangerous page and blocked it. Blocked device code sign-in and ClickFix pages appear this way with threat level `CRITICAL` (see [Device Code and ClickFix Protection](../features/device-code-and-clickfix-protection.md)).

**Security Threat Detected** with details starting **Domain squatting detected**: the site's address closely resembles one of your protected domains (see [Domain Squatting Detection](../features/domain-squatting-detection.md)). **Action Taken** shows what happened next:

* `BLOCKED`: the page was blocked.
* `WARNED`: a warning banner was shown and the page stayed open.
* `LOGGED`: nothing was shown to the user. The detection was only recorded here, and sent to reporting and webhooks where those are set up.

**Page Scanned** with threat level `NONE`: Check scanned a page and found nothing wrong. These appear only while **Developer Mode (enables debug logging)** is on.

**Legitimate Access** with threat level `NONE`: Check confirmed the page was a genuine Microsoft sign-in page. These also appear only while **Developer Mode (enables debug logging)** is on.

### Investigating Suspicious Activity <a href="#investigating-suspicious-activity" id="investigating-suspicious-activity"></a>

1. Note the time you were blocked or saw a warning.
2. Look for **Threat Blocked** or **Security Threat Detected** entries around that time.
3. Click the entry to see why Check acted.
4. Check the **URL/Domain**: is it a site you meant to visit?
5. If you think the page was blocked by mistake, contact your IT department with the entry's details, or see [Common Issues](../troubleshooting/common-issues.md).

For example, you tried to sign in to Microsoft 365 and were blocked. The log shows a **Threat Blocked** entry at that time for `office365-login-secure[.]com` with threat level `HIGH`, which tells you Check stopped a fake sign-in page.

### Preparing Logs for Support <a href="#configuring-log-detail-level" id="configuring-log-detail-level"></a>

1. Turn on **Developer Mode (enables debug logging)** and click **Save Settings**.
2. Reproduce the problem.
3. Click **Export Logs** straight away.
4. Turn **Developer Mode (enables debug logging)** off again and click **Save Settings**.
5. Send the exported file to support, or check [Common Issues](../troubleshooting/common-issues.md) first.

## When Check Is Managed by Policy

When your organisation manages Check through policy, the options page opens on Activity Logs, because the General, Detection Rules, and Branding sections are hidden. You can still read, refresh, and export the logs, and **Developer Mode (enables debug logging)** stays available for troubleshooting; the save button reads **Save Available Settings** instead of **Save Settings**. **Clear Logs** is hidden, so the history stays available for your IT department to investigate incidents. The **Enterprise Managed** notice at the top of the page includes an **Update Rules Now** button that downloads the latest detection rules straight away.
