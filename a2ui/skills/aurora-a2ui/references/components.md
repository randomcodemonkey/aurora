# Aurora A2UI components

`*` marks a required property. `DynamicX` values accept a literal, `{"@path": "/data/path"}` or a function call; `Child` is a component id; `ChildList` is an array of ids or `{componentId, path}` (a template rendered once per item). `Action` is `{"event": {"name": ...}}` or `{"functionCall": {"@call": ..., "args": ...}}`.

| Component | Use for | Properties |
| --- | --- | --- |
| `Text` | A line of text. Plain text only - no markdown, HTML or links. | `text*`: DynamicString<br>`variant`: body, caption, h1, h2, h3, eyebrow, mono, code |
| `Image` | An image from an http(s) or data: URL. | `url*`: DynamicString<br>`description`: DynamicString<br>`fit`: cover, contain |
| `Icon` | A Font Awesome solid icon, e.g. "gear", "xmark", "circle-info". | `name*`: string |
| `Row` | A horizontal flex row. | `children*`: ChildList<br>`justify`: start, center, end, space-between<br>`align`: start, center, end, stretch, baseline |
| `Column` | A vertical stack. | `children*`: ChildList<br>`justify`: start, center, end, space-between<br>`align`: start, center, end, stretch<br>`gap`: sm, lg |
| `Grid` | A responsive grid of cards or tiles. | `children*`: ChildList<br>`columns`: 2, 3, auto, wide |
| `List` | A list surface. Use ListItem children for rows with a title, meta and actions. | `children*`: ChildList<br>`direction`: vertical, horizontal |
| `ListItem` | One list row: optional dot, title, meta, actions and a stacked body. | `title*`: DynamicString<br>`meta`: DynamicString<br>`dot`: green, yellow, amber, blue, gray, red<br>`badge`: DynamicString<br>`badgeVariant`: default, success, danger, warning, info<br>`active`: boolean<br>`href`: string<br>`action`: Action<br>`children`: ChildList |
| `Card` | A bordered panel with an optional header, body and footer. Cards never nest. | `title`: DynamicString<br>`subtitle`: DynamicString<br>`badge`: DynamicString<br>`badgeVariant`: default, success, danger, warning, info<br>`actions`: ChildList<br>`children`: ChildList<br>`footer`: ChildList<br>`variant`: default, success, warning, danger, info, accent<br>`flush`: boolean<br>`scroll`: boolean |
| `HeaderRow` | Page header: title on the left, actions on the right. | `title*`: DynamicString<br>`actions`: ChildList |
| `Stat` | A large stat value with a label, as used on dashboards. | `value*`: DynamicString<br>`label`: DynamicString<br>`compact`: boolean |
| `Progress` | A progress bar. | `value*`: DynamicNumber<br>`variant`: default, success, danger, warning, info<br>`thin`: boolean |
| `DetailRow` | A key/value row (Region / eu-north-1). | `key*`: DynamicString<br>`value*`: DynamicString |
| `Table` | Responsive data table: a real table on desktop, one card per row below 768px. Every cell gets its column label automatically. | `columns*`: array<{ label*: DynamicString, key*: string, format: text, badge, mono, dot, actions }><br>`rows*`: DynamicValue<br>`toolbar`: ChildList<br>`footer`: ChildList<br>`empty`: DynamicString |
| `Button` | A button. Use a Text child for the label, or the label shorthand. | `child`: Child<br>`label`: DynamicString<br>`variant`: default, primary, ghost, danger, success, warning, info, chrome, chrome-icon<br>`size`: sm, md, lg<br>`block`: boolean<br>`copy`: DynamicString<br>`href`: string<br>`action`: Action |
| `TextField` | A labelled text input. | `label*`: DynamicString<br>`value*`: DynamicString<br>`placeholder`: DynamicString<br>`variant`: shortText, longText, number, obscured, email<br>`hint`: DynamicString |
| `CheckBox` | A labelled checkbox. | `label*`: DynamicString<br>`value*`: DynamicBoolean |
| `Toggle` | A switch with a label. | `label*`: DynamicString<br>`value*`: DynamicBoolean |
| `ChoicePicker` | Choose one or more from a fixed set (select, radio or chips). | `label*`: DynamicString<br>`options*`: array<{ label*: DynamicString, value*: string }><br>`value*`: DynamicStringList<br>`multiple`: boolean<br>`display`: select, radio, chips |
| `Slider` | A range slider. | `label*`: DynamicString<br>`value*`: DynamicNumber<br>`min`: number<br>`max`: number<br>`step`: number |
| `DateTimeInput` | A date, time or date-time input. | `label*`: DynamicString<br>`value*`: DynamicString<br>`variant`: date, time, datetime |
| `Badge` | A status pill. | `label*`: DynamicString<br>`variant`: default, success, danger, warning, info<br>`pulse`: boolean |
| `Alert` | An inline notice with an icon, title and body. | `variant`: success, danger, warning, info<br>`title`: DynamicString<br>`text*`: DynamicString |
| `Toast` | A transient corner notice. Renders in a fixed toast stack; no auto-dismiss. | `variant`: default, success, danger, warning, info<br>`title`: DynamicString<br>`text*`: DynamicString<br>`icon`: boolean |
| `Spinner` | A loading spinner, optionally with a label. | `large`: boolean<br>`label`: DynamicString |
| `Empty` | A centered "nothing here" line. | `text`: DynamicString |
| `Divider` | A horizontal or vertical rule. | `axis`: horizontal, vertical |
| `Tabs` | Tabbed panels. Each tab owns one child component. | `tabs*`: array<{ title*: DynamicString, child*: Child }><br>`variant`: default, pills |
| `Modal` | A dialog. The trigger opens it; content is the dialog body. | `title*`: DynamicString<br>`trigger*`: Child<br>`content*`: Child<br>`footer`: ChildList<br>`size`: sm, md, lg, xl |
| `Dropdown` | A button that opens a menu of actions. | `label*`: DynamicString<br>`items*`: array<{ label*: DynamicString, action: Action, badge: DynamicString, badgeVariant: default, success, danger, warning, info, active: boolean, disabled: boolean, separator: boolean }><br>`variant`: default, primary, ghost, chrome<br>`left`: boolean |
| `Menu` | A CSS-only <details> menu of actions that stays open while used. | `label*`: DynamicString<br>`items*`: array<{ label*: DynamicString, action: Action, badge: DynamicString, badgeVariant: default, success, danger, warning, info, active: boolean, disabled: boolean, separator: boolean }><br>`right`: boolean |
| `Typeahead` | A searchable picker. Needs aurora.js for filtering. | `label*`: DynamicString<br>`value*`: DynamicString<br>`placeholder`: DynamicString<br>`options*`: array<{ label*: DynamicString, value*: string }><br>`size`: sm, md |
| `Toolbar` | A light one-row toolbar: controls left, actions right. | `children*`: ChildList<br>`end`: ChildList |
| `FormSection` | A titled group of fields. | `title*`: DynamicString<br>`actions`: ChildList<br>`children`: ChildList |
| `Timeline` | An ordered event history. | `items*`: array<{ title*: DynamicString, time: DynamicString, text: DynamicString, variant: default, success, danger, warning, info }> |
| `Crumbs` | Breadcrumbs for the current page. | `items*`: array<{ label*: DynamicString, href: string }><br>`current`: DynamicString |
| `PageSplit` | A settings-style split page: a sticky section rail and the open section. | `sections*`: array<{ id*: string, title*: DynamicString, child*: Child }> |
| `SplitPane` | Master/detail: an independently scrolling side list and main pane. | `side*`: ChildList<br>`children*`: ChildList |
| `EditableList` | An editable list of strings with add and remove controls. | `items*`: DynamicStringList<br>`placeholder`: DynamicString<br>`addLabel`: DynamicString |
| `Chrome` | The full application frame. Use it as the surface root for an app page: header, context, primary nav, content sheet and footer. | `brand*`: DynamicString<br>`brandSub`: DynamicString<br>`brandHref`: string<br>`logo`: string<br>`title*`: DynamicString<br>`description`: DynamicString<br>`crumbs`: array<{ label*: DynamicString, href: string }><br>`actions`: ChildList<br>`contextActions`: ChildList<br>`nav`: array<{ label*: DynamicString, href: string, active: boolean, badge: DynamicString, items: array<{ label*: DynamicString, href: string, active: boolean, dot: green, yellow, amber, blue, gray, red }> }><br>`mode`: tabs, sidebar<br>`pinned`: boolean<br>`sticky`: boolean<br>`mobileHeader`: boolean<br>`footer`: DynamicString<br>`footerEnd`: DynamicString<br>`children`: ChildList |
| `Login` | A standalone login page: centred title and description above a form box, footer below. | `title*`: DynamicString<br>`description`: DynamicString<br>`children*`: ChildList<br>`alt`: DynamicString<br>`footer`: DynamicString |

## Functions

Renderer-side functions usable in any dynamic value or check:

| Function | Returns | Use for |
| --- | --- | --- |
| `required` | validationResult | Checks that the value is not null, undefined or empty. |
| `regex` | validationResult | Checks that the value matches an ECMAScript regular expression (no flags). |
| `length` | validationResult | Checks string length constraints. |
| `numeric` | validationResult | Checks numeric range constraints. |
| `email` | validationResult | Checks that the value is an email address. |
| `formatString` | string | Interpolates `${/data/path}` and `${functionName()}` expressions into a string. |
| `formatNumber` | string | Formats a number with locale grouping and fixed decimals. |
| `formatCurrency` | string | Formats a number as a currency string. |
| `formatDate` | string | Formats a date with a TR35 pattern such as "MMM dd, yyyy" or "HH:mm". |
| `pluralize` | string | Picks the CLDR plural category string for a count; "other" is required. |
| `openUrl` | void | Opens a URL in a new tab (requires user activation). Only http(s) URLs are opened. |
| `and` | boolean | Logical AND of boolean/validation values. |
| `or` | boolean | Logical OR of boolean/validation values. |
| `not` | boolean | Logical NOT of a boolean/validation value. |

## Patterns

- Card dashboard: `Grid` (or `Row`) of `Card`s, each with `Stat`, `Progress`, `Badge` and `DetailRow`.
- Responsive table: `Card` (`flush`) around `Table`, with a `Toolbar` as `toolbar` and a `Text` as `footer`.
- Settings page: `PageSplit` with one `Card` per `section`.
- Master/detail: `SplitPane` with a `List` of `ListItem`s on the side.
- Dialog form: `Modal` whose content is a `FormSection` of `TextField`s.
- Editable list: `EditableList` bound to a string array.
- Alerts and toasts: `Alert` in place where the problem is, `Toast` for something that happened elsewhere.
- Application page: `Chrome` as the root, page content in `children`. Sign-in page: `Login` as the root.
