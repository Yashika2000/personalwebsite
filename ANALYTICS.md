# Website analytics

The shared layout loads `public/js/analytics.js` on every page, using GA4 web stream `G-3SRKM0WMTZ`. You can override it with the hosting environment variable `GA_MEASUREMENT_ID`. Setting it to `disabled` disables this loader. Keep only one Google tag installation for this stream; do not also paste the same config tag into another template or Tag Manager.

GA4's config command sends the page's `page_view` automatically. This site uses full-page navigation, so each visited route gets a page view, including direct visits and reloads. Web pages use `page_view`; app-style `screen_view` events are unnecessary. Dialog openings use `dialog_view` without artificially increasing page views.

| Event | Meaning | Extra parameters |
| --- | --- | --- |
| `page_view` | A page loaded, including Book and Contact | Page location and page title |
| `book_buy_click` | Get your copy activated | `book_title`, `placement` |
| `dialog_view` | A dialog successfully opened | `dialog_id` (`buy`, `project`, `lightbox`, `menu`) |
| `book_region_select` | A visitor explicitly selected a store region | `book_region` |
| `book_store_click` | An available paperback or ebook store link activated | `book_title`, `book_region`, `book_format`, `store`, `link_url` |
| `cv_download_click` | A Download CV PDF link activated | `file_name`, `placement` |
| `photography_portfolio_click` | Adobe Stock or Shutterstock link activated | `platform`, `link_url` |
| `contact_page_click` | A link to Contact activated | `destination_path`, `placement` |
| `contact_link_click` | Email, LinkedIn or GitHub activated in Contact | `contact_method` |
| `generate_lead` | Contact form endpoint returned success | `form_name` |
| `navigation_click` | Another internal page link activated | `destination_path`, `placement` |
| `photo_open` | A gallery photo activated | `photo_path` |
| `project_open` | A project card activated | `project_id` |

Custom events also include `page_path`. Click events work for touch, mouse and keyboard activation and do not delay navigation. Unavailable book links and automatic region selection do not count as clicks. CV events count download intent, not completed PDF transfers. Store and portfolio events count outbound clicks, not verified destination page loads or purchases. Form values and email addresses are not included in custom event payloads; outbound URLs exclude query strings and fragments.

## Reports to use

- Use **Realtime** to confirm visits and events after deployment. For detailed debugging, set `GA_DEBUG=true` in the server environment, restart, and use **DebugView**. Disable the flag after testing. Collection still depends on browser settings, blockers and any consent setup.
- In **Pages and screens**, compare page paths `/book`, `/photography`, `/about` and `/contact` for views and users.
- In **Events**, compare event count and total users for the custom event names above. Standard reports are not immediate; allow processing time after testing in Realtime.
- In **Admin → Custom definitions**, register event-scoped custom dimensions for `book_region`, `book_format`, `store`, `platform`, `placement`, `contact_method` and `dialog_id`. Add others from the table only when needed. This enables breakdowns in reports and explorations.
- In **Explore → Funnel exploration**, use: `page_view` with page path `/book` → `book_buy_click` → `book_store_click` with `store=amazon`. Use an open funnel if you also want people who open the buy dialog directly from Home. Compare users through the funnel rather than dividing raw click counts by page views.
- Mark `book_store_click`, `cv_download_click`, `photography_portfolio_click` and/or `generate_lead` as key events if these are the actions you want to prioritize. These are intent signals, not purchase confirmations.

Enhanced measurement may additionally emit generic `click`, `file_download` or form events. Use the named custom events above for these reports and do not sum them with generic events as if they were separate actions. `generate_lead` is dispatched only after a successful response. The current contact form still has a `YOUR_FORM_ID` placeholder, so configure its endpoint before expecting successful leads.

The reporting setup above happens in your Analytics property; adding website code does not create custom definitions or saved reports in the Google account. Historical clicks from before this code was deployed cannot be reconstructed by it.

Google references: [page views](https://developers.google.com/analytics/devguides/collection/ga4/views), [event parameters and custom definitions](https://developers.google.com/analytics/devguides/collection/ga4/event-parameters), [DebugView](https://support.google.com/analytics/answer/7201382).
