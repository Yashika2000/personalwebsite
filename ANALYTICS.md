# Website analytics

The shared layout loads `public/js/analytics.js` on every page, using GA4 web stream `G-3SRKM0WMTZ`. You can override it with the hosting environment variable `GA_MEASUREMENT_ID`. Setting it to `disabled` disables this loader. Keep only one Google tag installation for this stream; do not also paste the same config tag into another template or Tag Manager.

GA4's config command sends the page's `page_view` automatically. This site uses full-page navigation, so each visited route gets a page view, including direct visits and reloads. Web pages use `page_view`; app-style `screen_view` events are unnecessary. Dialog openings use `dialog_view` without artificially increasing page views.

| Event | Meaning | Extra parameters |
| --- | --- | --- |
| `page_view` | A page loaded, including Book and Contact | Page location and page title |
| `book_buy_tap_event` | Get your copy activated | `book_title`, `placement` |
| `dialog_view` | A dialog successfully opened | `dialog_id` (`buy`, `project`, `lightbox`, `menu`) |
| `book_region_tap_event` | A visitor explicitly selected a store region | `book_region` |
| `book_store_tap_event` | An available paperback or ebook store link activated | `book_title`, `book_region`, `book_format`, `store`, `link_url` |
| `cv_download_tap_event` | A Download CV PDF link activated | `file_name`, `placement` |
| `adobe_stock_tap_event` | Adobe Stock portfolio activated | `platform`, `link_url` |
| `shutterstock_tap_event` | Shutterstock portfolio activated | `platform`, `link_url` |
| `contact_page_tap_event` | A link to Contact activated | `destination_path`, `placement` |
| `contact_link_tap_button` | Email, LinkedIn or GitHub activated in Contact | `contact_method` |
| `contact_submit_tap_event` | Contact submit button activated, including unsuccessful attempts | `placement` |
| `contact_send_another_tap_event` | Send another message activated | `placement` |
| `generate_lead` | Contact form endpoint returned success | `form_name` |
| `navigation_tap_event` | Another internal page link activated | `destination_path`, `placement` |
| `photo_tap_event` | A gallery photo activated | `photo_path` |
| `shigotojp_tap_event` | ShigotoJP project card activated | `project_id` |
| `shigotojp_demo_tap_event` | ShigotoJP demo activated | `project_id`, `link_type`, `link_url` |
| `shigotojp_github_tap_event` | ShigotoJP source activated | `project_id`, `link_type`, `link_url` |
| `writers_journal_tap_event` | Writer's Journal project card activated | `project_id` |
| `writers_journal_demo_tap_event` | Writer's Journal demo activated | `project_id`, `link_type`, `link_url` |
| `writers_journal_github_tap_event` | Writer's Journal source activated | `project_id`, `link_type`, `link_url` |
| `shinrai_bank_tap_event` | Shinrai Bank project card activated | `project_id` |
| `shinrai_bank_demo_tap_event` | Shinrai Bank demo activated | `project_id`, `link_type`, `link_url` |
| `shinrai_bank_github_tap_event` | Shinrai Bank source activated | `project_id`, `link_type`, `link_url` |
| `footer_linkedin_tap_event` | Footer LinkedIn link activated | `platform`, `link_url` |
| `footer_facebook_tap_event` | Footer Facebook link activated | `platform`, `link_url` |
| `footer_instagram_tap_event` | Footer Instagram link activated | `platform`, `link_url` |
| `footer_github_tap_event` | Footer GitHub link activated | `platform`, `link_url` |
| `menu_open_tap_event` | Mobile menu button activated | `placement` |
| `dialog_close_tap_event` | Popup close button activated | `dialog_id`, `placement` |

Tap events use the browser's `click` activation handler so mouse, touch and keyboard each work without firing duplicate touch and click events. The old custom event names ending in `_click`, plus `project_open`, `photo_open` and `book_region_select`, are no longer emitted. Historical events retain their original names in GA4. Update any saved filters, key events or funnel steps that used the old names. GA4's own automatic event names (including `page_view`) remain unchanged.

Custom events also include `page_path`. Click events work for touch, mouse and keyboard activation and do not delay navigation. Unavailable book links and automatic region selection do not count as clicks. CV events count download intent, not completed PDF transfers. Store and portfolio events count outbound clicks, not verified destination page loads or purchases. Form values and email addresses are not included in custom event payloads; outbound URLs exclude query strings and fragments.

## Reports to use

For distinct pages, open **Pages and screens** and select **Page path and screen class** as the table dimension. The former shared page title grouped older visits under Yashika Lanjewar; the layout now uses each route's title for new visits.

For acquisition, use **Traffic acquisition** with **Session source / medium** (rather than First user source / medium, which answers where someone originally came from). Tag the links you share externally, for example `/book?utm_source=instagram&utm_medium=social&utm_campaign=book_launch`. Use consistent sources such as `instagram`, `linkedin` and `newsletter`, with appropriate mediums such as `social` and `email`. Preserve these parameters through redirects. The GA config preserves the full incoming page URL for campaign attribution. Do not put personal information in URLs or UTM values, or tag internal navigation with UTMs. Direct/bookmark visits and visits with no available referral information can still appear as `(direct) / (none)`; missing historical sources cannot be recovered.

- Use **Realtime** to confirm visits and events after deployment. For detailed debugging, set `GA_DEBUG=true` in the server environment, restart, and use **DebugView**. Disable the flag after testing. Collection still depends on browser settings, blockers and any consent setup.
- In **Pages and screens**, compare page paths `/book`, `/photography`, `/about` and `/contact` for views and users.
- In **Events**, compare event count and total users for the custom event names above. Standard reports are not immediate; allow processing time after testing in Realtime.
- In **Admin → Custom definitions**, register event-scoped custom dimensions for `book_region`, `book_format`, `store`, `platform`, `placement`, `contact_method` and `dialog_id`. Add others from the table only when needed. This enables breakdowns in reports and explorations.
- In **Explore → Funnel exploration**, use: `page_view` with page path `/book` → `book_buy_tap_event` → `book_store_tap_event` with `store=amazon`. Use an open funnel if you also want people who open the buy dialog directly from Home. Compare users through the funnel rather than dividing raw click counts by page views.
- Mark `book_store_tap_event`, `cv_download_tap_event`, `adobe_stock_tap_event`, `shutterstock_tap_event` and/or `generate_lead` as key events if these are the actions you want to prioritize. These are intent signals, not purchase confirmations.

Enhanced measurement may additionally emit generic `click`, `file_download` or form events. Use the named custom events above for these reports and do not sum them with generic events as if they were separate actions. `generate_lead` is dispatched only after a successful response. The current contact form still has a `YOUR_FORM_ID` placeholder, so configure its endpoint before expecting successful leads.

The reporting setup above happens in your Analytics property; adding website code does not create custom definitions or saved reports in the Google account. Historical clicks from before this code was deployed cannot be reconstructed by it.

Google references: [page views](https://developers.google.com/analytics/devguides/collection/ga4/views), [event parameters and custom definitions](https://developers.google.com/analytics/devguides/collection/ga4/event-parameters), [DebugView](https://support.google.com/analytics/answer/7201382).
