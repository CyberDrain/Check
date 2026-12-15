# Branding

The Branding section replaces Check's name, logo, colour, and support links with your organisation's own, so users see who protects them and where to get help.

## Where Branding Appears

* **Extension popup**: the product name and logo in the header, the primary colour, your company name in the footer, and the **Support**, **Privacy**, and **About** links.
* **Options page**: the product name and logo in the sidebar, and the primary colour.
* **Blocked page**: the heading reads **Access Blocked by** your product name, the footer reads **Protected by** your company name, and the logo and primary colour are applied. The **Contact Admin** button appears only when a support email is set.
* **Warning banner**: your logo and **Protected by** your company name. When a support email is set, the banner also offers a **Report as clean/safe** link that emails your support address.

## Company Information

### Company Name

The name shown as **Protected by** on the blocked page and warning banner, and in the popup footer. If you leave it empty, the blocked page and banner use the product name instead.

### Product Name

What the extension calls itself, for example "Contoso Security" instead of "Check". It appears in the popup header, the options page sidebar, and the blocked page heading. If you leave it empty, Check is used.

### Support Email

The address users contact for help. The **Contact Admin** button on the blocked page opens an email to this address with details of the blocked page, and the warning banner's **Report as clean/safe** link emails it too. If you leave it empty, both are hidden. Set this if you want users to be able to reach you from a block.

### Support URL

The page opened by the **Support** link in the popup, for example `https://support.yourcompany.com`. If you leave it empty, the **Support** link does nothing.

### Privacy URL

The page opened by the **Privacy** link in the popup, for example `https://yourcompany.com/privacy`. If you leave it empty, the **Privacy** link does nothing.

### About URL

The page opened by the **About** link in the popup, for example `https://yourcompany.com/about`. If you leave it empty, the link opens Check's own [About](about.md) page.

## Visual Customization

### Primary Color

The main colour for buttons and highlights in the popup, the options page, and the blocked page. The default is Check orange, `#F77F00`.

### Logo URL

The web address of your logo, for example `https://yourcompany.com/logo.png`. It replaces the Check logo in the popup, the options page, the blocked page, and the warning banner. If the image cannot be loaded, the popup and options page fall back to the Check logo. Use an `https://` address that anyone can open without signing in; a square image around 48 by 48 pixels, and no larger than 128 by 128 pixels, displays best.

## Preview

Shows how the popup header and a sample button look with your product name, logo, and primary colour. It updates as you type, before you save. Click **Save Settings** to apply your branding.

## Setting Branding by Policy

For IT admins. Branding set by policy overrides anything set on the options page, and the Branding section is hidden from users. Every option above is a `customBranding` policy setting:

```json
{
  "customBranding": {
    "companyName": "Contoso Corporation",
    "productName": "Contoso Defender",
    "supportEmail": "security@contoso.com",
    "supportUrl": "https://support.contoso.com",
    "privacyPolicyUrl": "https://contoso.com/privacy",
    "aboutUrl": "https://contoso.com/about",
    "primaryColor": "#0078D4",
    "logoUrl": "https://contoso.com/assets/logo.png"
  }
}
```

Include only the settings you want to set. How you deliver them depends on the browser and tool:

* **Chrome and Edge on Windows**: use the Group Policy templates or the deployment script in [Domain Deployment](../deployment/chrome-edge-deployment-instructions/windows/domain-deployment.md). Both write the settings to the registry under the extension's `policy\customBranding` key.
* **Chrome and Edge on macOS**: see [macOS](../deployment/chrome-edge-deployment-instructions/macos.md).
* **Firefox**: add the `customBranding` object under `3rdparty.Extensions.check@cyberdrain.com` in `policies.json`, as shown in [Firefox Deployment](../deployment/firefox-deployment.md).

## Troubleshooting

<details>

<summary>My logo does not show</summary>

Open the logo address in a new browser tab. If it does not load there, or asks you to sign in, Check cannot load it either and shows the Check logo instead. Make sure the address starts with `https://` and points straight at a PNG, JPG, or SVG image.

</details>

<details>

<summary>My branding changes do not appear</summary>

Click **Save Settings**, then close and reopen the popup or reload the page. If the Branding section is missing from the options page, your organisation sets branding through policy and only your IT department can change it.

</details>

<details>

<summary>Branding set by policy does not appear</summary>

Check that the policy reached the device: open `chrome://policy` or `edge://policy` and look for the Check extension's settings, or `about:policies` in Firefox. Then restart the browser.

</details>

{% hint style="warning" %}
When your organisation manages Check through policy, the **General**, **Detection Rules** and **Branding** sections are hidden, and the page header shows **Managed by Policy**. Your IT department sets these options for you.
{% endhint %}
