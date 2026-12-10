// Aurora's A2UI catalog: every aurora component, chrome element and pattern
// composition as an A2UI component type, plus the renderer-side functions.
// build.js writes this to catalog.json - the file an agent is prompted with.

export const AURORA_CATALOG_ID = 'https://aurora.randomcodemonkey.dev/a2ui/1.0/catalog.json';

const common = (name) => ({ $ref: `common_types.json#/$defs/${name}` });

const P = {
  string: (description) => ({ type: 'string', description }),
  number: (description) => ({ type: 'number', description }),
  boolean: (description) => ({ type: 'boolean', description }),
  dynamicString: (description) => ({ ...common('DynamicString'), description }),
  dynamicNumber: (description) => ({ ...common('DynamicNumber'), description }),
  dynamicBoolean: (description) => ({ ...common('DynamicBoolean'), description }),
  dynamicStringList: (description) => ({ ...common('DynamicStringList'), description }),
  dynamicValue: (description) => ({ ...common('DynamicValue'), description }),
  child: (description) => ({ ...common('Child'), description }),
  childList: (description) => ({ ...common('ChildList'), description }),
  action: (description) => ({ ...common('Action'), description }),
  enum: (values, fallback, description) => ({
    type: 'string',
    enum: values,
    default: fallback,
    description,
  }),
  array: (items, description) => ({ type: 'array', items, description }),
  object: (properties, required, description) => ({
    type: 'object',
    properties,
    required,
    additionalProperties: false,
    description,
  }),
  any: (description) => ({ description }),
};

const variant = () =>
  P.enum(['default', 'success', 'danger', 'warning', 'info'], 'default', 'Severity/colour variant.');

const actionItem = (description) =>
  P.object(
    {
      label: P.dynamicString('Item label.'),
      action: P.action('What clicking the item does.'),
      badge: P.dynamicString('Optional trailing badge label.'),
      badgeVariant: variant(),
      active: P.boolean('Marks the item as the current one.'),
      disabled: P.boolean('Disables the item.'),
      separator: P.boolean('Draws a separator line instead of an item.'),
    },
    ['label'],
    description,
  );

const tableCell = (description) =>
  P.object(
    {
      label: P.dynamicString('Cell text (a literal string is used as-is).'),
      variant: variant(),
      action: P.action('Makes the cell a button.'),
    },
    [],
    description,
  );

const tableColumn = () =>
  P.object(
    {
      label: P.dynamicString('Column header, also the mobile card label.'),
      key: P.string('Key into each row object.'),
      format: P.enum(['text', 'badge', 'mono', 'dot', 'actions'], 'text', 'How the row value is drawn.'),
    },
    ['label', 'key'],
    'One table column.',
  );

const navItem = () =>
  P.object(
    {
      label: P.dynamicString('Tab label.'),
      href: P.string('Link target; omit for an action-less tab.'),
      active: P.boolean('Marks the current page.'),
      badge: P.dynamicString('Optional trailing badge label.'),
      items: P.array(
        P.object(
          { label: P.dynamicString('Sub-item label.'), href: P.string('Link target.'), active: P.boolean('Marks the current page.'), dot: P.enum(['green', 'yellow', 'amber', 'blue', 'gray', 'red'], 'gray', 'Status dot colour.') },
          ['label'],
          'One second-level item.',
        ),
        'Second-level items; shown in sidebar mode and the drawer only.',
      ),
    },
    ['label'],
    'One primary navigation item.',
  );

const section = () =>
  P.object(
    {
      id: P.string('Section id, deep linked in the URL hash.'),
      title: P.dynamicString('Rail label.'),
      child: P.child('Section content.'),
    },
    ['id', 'title', 'child'],
    'One page-split section.',
  );

const marker = (description) => ({ ...P.boolean(description) });

// Each component: { description, props, required?, checkable? }.
// `component` and the shared envelope keys are added by componentSchema().
const COMPONENTS = {
  Text: {
    description: 'A line of text. Plain text only - no markdown, HTML or links.',
    props: {
      text: P.dynamicString('The text.'),
      variant: P.enum(
        ['body', 'caption', 'h1', 'h2', 'h3', 'eyebrow', 'mono', 'code'],
        'body',
        'Text style: body, caption, h1-h3, eyebrow (small uppercase label), mono, code.',
      ),
    },
    required: ['text'],
  },
  Image: {
    description: 'An image from an http(s) or data: URL.',
    props: {
      url: P.dynamicString('Image URL: http(s), or a data URL such as data:image/png;base64,....'),
      description: P.dynamicString('Alt text.'),
      fit: P.enum(['cover', 'contain'], 'cover', 'How the image fills its box.'),
    },
    required: ['url'],
  },
  Icon: {
    description: 'A Font Awesome solid icon, e.g. "gear", "xmark", "circle-info".',
    props: { name: P.string('Font Awesome name without the "fa-" prefix.') },
    required: ['name'],
  },
  Row: {
    description: 'A horizontal flex row.',
    props: {
      children: P.childList('Row items.'),
      justify: P.enum(['start', 'center', 'end', 'space-between'], 'start', 'Horizontal alignment.'),
      align: P.enum(['start', 'center', 'end', 'stretch', 'baseline'], 'center', 'Cross-axis alignment.'),
    },
    required: ['children'],
  },
  Column: {
    description: 'A vertical stack.',
    props: {
      children: P.childList('Stacked items.'),
      justify: P.enum(['start', 'center', 'end', 'space-between'], 'start', 'Vertical alignment.'),
      align: P.enum(['start', 'center', 'end', 'stretch'], 'stretch', 'Cross-axis alignment.'),
      gap: P.enum(['sm', 'lg'], 'sm', 'Stack gap.'),
    },
    required: ['children'],
  },
  Grid: {
    description: 'A responsive grid of cards or tiles.',
    props: {
      children: P.childList('Grid items.'),
      columns: P.enum(['2', '3', 'auto', 'wide'], 'auto', 'Two, three, auto-fill cards (16rem) or wide cards (22rem).'),
    },
    required: ['children'],
  },
  List: {
    description: 'A list surface. Use ListItem children for rows with a title, meta and actions.',
    props: {
      children: P.childList('List rows.'),
      direction: P.enum(['vertical', 'horizontal'], 'vertical', 'Layout direction.'),
    },
    required: ['children'],
  },
  ListItem: {
    description: 'One list row: optional dot, title, meta, actions and a stacked body.',
    props: {
      title: P.dynamicString('Row title.'),
      meta: P.dynamicString('Muted trailing text.'),
      dot: P.enum(['green', 'yellow', 'amber', 'blue', 'gray', 'red'], 'gray', 'Status dot colour.'),
      badge: P.dynamicString('Trailing badge label.'),
      badgeVariant: variant(),
      active: P.boolean('Marks the selected row.'),
      href: P.string('Makes the row a link.'),
      action: P.action('Makes the row a button.'),
      children: P.childList('Content below the header line (the row becomes a stack).'),
    },
    required: ['title'],
  },
  Card: {
    description: 'A bordered panel with an optional header, body and footer. Cards never nest.',
    props: {
      title: P.dynamicString('Header title.'),
      subtitle: P.dynamicString('Inline header subtitle.'),
      badge: P.dynamicString('Small badge after the title.'),
      badgeVariant: variant(),
      actions: P.childList('Buttons on the right of the header.'),
      children: P.childList('Card body.'),
      footer: P.childList('Footer actions, pinned to the bottom.'),
      variant: P.enum(
        ['default', 'success', 'warning', 'danger', 'info', 'accent'],
        'default',
        'Coloured border and tint for an attention-needing card.',
      ),
      flush: marker('Remove the body padding (tables, split panes).'),
      scroll: marker('Let the card scroll its own content.'),
    },
  },
  HeaderRow: {
    description: 'Page header: title on the left, actions on the right.',
    props: { title: P.dynamicString('Page title.'), actions: P.childList('Header actions.') },
    required: ['title'],
  },
  Stat: {
    description: 'A large stat value with a label, as used on dashboards.',
    props: {
      value: P.dynamicString('The value (format numbers with formatNumber).'),
      label: P.dynamicString('The caption under the value.'),
      compact: marker('Smaller value, for cards.'),
    },
    required: ['value'],
  },
  Progress: {
    description: 'A progress bar.',
    props: {
      value: P.dynamicNumber('Percentage 0-100.'),
      variant: variant(),
      thin: marker('Thin bar.'),
    },
    required: ['value'],
  },
  DetailRow: {
    description: 'A key/value row (Region / eu-north-1).',
    props: { key: P.dynamicString('The key.'), value: P.dynamicString('The value.') },
    required: ['key', 'value'],
  },
  Table: {
    description:
      'Responsive data table: a real table on desktop, one card per row below 768px. Every cell gets its column label automatically.',
    props: {
      columns: P.array(tableColumn(), 'Columns.'),
      rows: P.dynamicValue('Rows: an array of objects, or a binding to one.'),
      toolbar: P.childList('Filters above the table.'),
      footer: P.childList('Count and pagination below the table.'),
      empty: P.dynamicString('Shown when there are no rows.'),
    },
    required: ['columns', 'rows'],
  },
  Button: {
    description: 'A button. Use a Text child for the label, or the label shorthand.',
    props: {
      child: P.child('Label content (Text or Icon).'),
      label: P.dynamicString('Label shorthand when there is no child.'),
      variant: P.enum(
        ['default', 'primary', 'ghost', 'danger', 'success', 'warning', 'info', 'chrome', 'chrome-icon'],
        'default',
        'Button style; chrome variants fit the header row.',
      ),
      size: P.enum(['sm', 'md', 'lg'], 'md', 'Button size.'),
      block: marker('Full width.'),
      copy: P.dynamicString('Copies this text to the clipboard (needs aurora.js).'),
      href: P.string('Renders a link instead of a button.'),
      action: P.action('What clicking does.'),
    },
  },
  TextField: {
    description: 'A labelled text input.',
    props: {
      label: P.dynamicString('Field label.'),
      value: P.dynamicString('Value, normally a binding.'),
      placeholder: P.dynamicString('Placeholder.'),
      variant: P.enum(
        ['shortText', 'longText', 'number', 'obscured', 'email'],
        'shortText',
        'Input kind: single line, textarea, number, password or email.',
      ),
      hint: P.dynamicString('Hint under the field.'),
    },
    required: ['label', 'value'],
    checkable: true,
  },
  CheckBox: {
    description: 'A labelled checkbox.',
    props: { label: P.dynamicString('Label.'), value: P.dynamicBoolean('Checked state.') },
    required: ['label', 'value'],
    checkable: true,
  },
  Toggle: {
    description: 'A switch with a label.',
    props: { label: P.dynamicString('Label.'), value: P.dynamicBoolean('On state.') },
    required: ['label', 'value'],
    checkable: true,
  },
  ChoicePicker: {
    description: 'Choose one or more from a fixed set (select, radio or chips).',
    props: {
      label: P.dynamicString('Field label.'),
      options: P.array(
        P.object({ label: P.dynamicString('Option label.'), value: P.string('Option value.') }, ['label', 'value'], 'One option.'),
        'Options.',
      ),
      value: P.dynamicStringList('Selected value(s).'),
      multiple: marker('Allow several selections.'),
      display: P.enum(['select', 'radio', 'chips'], 'select', 'How the options are drawn.'),
    },
    required: ['label', 'options', 'value'],
    checkable: true,
  },
  Slider: {
    description: 'A range slider.',
    props: {
      label: P.dynamicString('Field label.'),
      value: P.dynamicNumber('Current value.'),
      min: P.number('Minimum (default 0).'),
      max: P.number('Maximum (default 100).'),
      step: P.number('Step (default 1).'),
    },
    required: ['label', 'value'],
    checkable: true,
  },
  DateTimeInput: {
    description: 'A date, time or date-time input.',
    props: {
      label: P.dynamicString('Field label.'),
      value: P.dynamicString('Value (ISO date/time string).'),
      variant: P.enum(['date', 'time', 'datetime'], 'date', 'Input precision.'),
    },
    required: ['label', 'value'],
    checkable: true,
  },
  Badge: {
    description: 'A status pill.',
    props: { label: P.dynamicString('Badge text.'), variant: variant(), pulse: marker('Pulse (a live indicator).') },
    required: ['label'],
  },
  Alert: {
    description: 'An inline notice with an icon, title and body.',
    props: {
      variant: P.enum(['success', 'danger', 'warning', 'info'], 'info', 'Severity.'),
      title: P.dynamicString('Bold title.'),
      text: P.dynamicString('Body text.'),
    },
    required: ['text'],
  },
  Toast: {
    description: 'A transient corner notice. Renders in a fixed toast stack; no auto-dismiss.',
    props: {
      variant: P.enum(['default', 'success', 'danger', 'warning', 'info'], 'default', 'Severity.'),
      title: P.dynamicString('Bold title.'),
      text: P.dynamicString('Body text.'),
      icon: marker('Show the severity icon.'),
    },
    required: ['text'],
  },
  Spinner: {
    description: 'A loading spinner, optionally with a label.',
    props: { large: marker('Large spinner.'), label: P.dynamicString('Text beside the spinner.') },
  },
  Empty: {
    description: 'A centered "nothing here" line.',
    props: { text: P.dynamicString('Message.') },
  },
  Divider: {
    description: 'A horizontal or vertical rule.',
    props: { axis: P.enum(['horizontal', 'vertical'], 'horizontal', 'Rule orientation.') },
  },
  Tabs: {
    description: 'Tabbed panels. Each tab owns one child component.',
    props: {
      tabs: P.array(
        P.object({ title: P.dynamicString('Tab label.'), child: P.child('Panel content.') }, ['title', 'child'], 'One tab.'),
        'Tabs.',
      ),
      variant: P.enum(['default', 'pills'], 'default', 'Tab bar style.'),
    },
    required: ['tabs'],
  },
  Modal: {
    description: 'A dialog. The trigger opens it; content is the dialog body.',
    props: {
      title: P.dynamicString('Dialog title.'),
      trigger: P.child('The control that opens the dialog.'),
      content: P.child('Dialog body.'),
      footer: P.childList('Dialog actions.'),
      size: P.enum(['sm', 'md', 'lg', 'xl'], 'md', 'Dialog width.'),
    },
    required: ['title', 'trigger', 'content'],
  },
  Dropdown: {
    description: 'A button that opens a menu of actions.',
    props: {
      label: P.dynamicString('Toggle label.'),
      items: P.array(actionItem('One menu item.'), 'Menu items.'),
      variant: P.enum(['default', 'primary', 'ghost', 'chrome'], 'default', 'Toggle style.'),
      left: marker('Align the panel to the left edge.'),
    },
    required: ['label', 'items'],
  },
  Menu: {
    description: 'A CSS-only <details> menu of actions that stays open while used.',
    props: {
      label: P.dynamicString('Summary label.'),
      items: P.array(actionItem('One menu item.'), 'Menu items.'),
      right: marker('Align the panel to the right edge.'),
    },
    required: ['label', 'items'],
  },
  Typeahead: {
    description: 'A searchable picker. Needs aurora.js for filtering.',
    props: {
      label: P.dynamicString('Field label.'),
      value: P.dynamicString('Selected value, normally a binding.'),
      placeholder: P.dynamicString('Placeholder.'),
      options: P.array(
        P.object({ label: P.dynamicString('Option label.'), value: P.string('Option value.') }, ['label', 'value'], 'One option.'),
        'Options.',
      ),
      size: P.enum(['sm', 'md'], 'md', 'Compact control for toolbars and table cells.'),
    },
    required: ['label', 'options', 'value'],
    checkable: true,
  },
  Toolbar: {
    description: 'A light one-row toolbar: controls left, actions right.',
    props: { children: P.childList('Controls.'), end: P.childList('Right-aligned actions.') },
    required: ['children'],
  },
  FormSection: {
    description: 'A titled group of fields.',
    props: {
      title: P.dynamicString('Section title.'),
      actions: P.childList('Section actions.'),
      children: P.childList('Fields.'),
    },
    required: ['title'],
  },
  Timeline: {
    description: 'An ordered event history.',
    props: {
      items: P.array(
        P.object(
          { title: P.dynamicString('Event title.'), time: P.dynamicString('Timestamp.'), text: P.dynamicString('Detail.'), variant: variant() },
          ['title'],
          'One timeline event.',
        ),
        'Events.',
      ),
    },
    required: ['items'],
  },
  Crumbs: {
    description: 'Breadcrumbs for the current page.',
    props: {
      items: P.array(
        P.object({ label: P.dynamicString('Crumb label.'), href: P.string('Link target.') }, ['label'], 'One crumb.'),
        'Crumbs, root first.',
      ),
      current: P.dynamicString('The current (non-linked) crumb; defaults to the last item.'),
    },
    required: ['items'],
  },
  PageSplit: {
    description: 'A settings-style split page: a sticky section rail and the open section.',
    props: { sections: P.array(section(), 'Sections, first open by default.') },
    required: ['sections'],
  },
  SplitPane: {
    description: 'Master/detail: an independently scrolling side list and main pane.',
    props: { side: P.childList('Side pane.'), children: P.childList('Main pane.') },
    required: ['side', 'children'],
  },
  EditableList: {
    description: 'An editable list of strings with add and remove controls.',
    props: {
      items: P.dynamicStringList('The values, normally a binding so edits persist.'),
      placeholder: P.dynamicString('Add-row placeholder.'),
      addLabel: P.dynamicString('Add button label.'),
    },
    required: ['items'],
  },
  Chrome: {
    description:
      'The full application frame. Use it as the surface root for an app page: header, context, primary nav, content sheet and footer.',
    props: {
      brand: P.dynamicString('Brand name.'),
      brandSub: P.dynamicString('Small text after the brand.'),
      brandHref: P.string('Brand link.'),
      logo: P.string('Logo image URL.'),
      title: P.dynamicString('Page title in the context row.'),
      description: P.dynamicString('One line under the title.'),
      crumbs: P.array(
        P.object({ label: P.dynamicString('Crumb label.'), href: P.string('Link target.') }, ['label'], 'One crumb.'),
        'Breadcrumbs above the title.',
      ),
      actions: P.childList('Header actions.'),
      contextActions: P.childList('Page actions in the context row.'),
      nav: P.array(navItem(), 'Primary navigation (tabs or sidebar rail).'),
      mode: P.enum(['tabs', 'sidebar'], 'tabs', 'Navigation layout.'),
      pinned: marker('The app owns an inner scroll area.'),
      sticky: marker('Pin the header while the page scrolls.'),
      mobileHeader: marker('Keep the header actions in the mobile bar.'),
      footer: P.dynamicString('Footer text.'),
      footerEnd: P.dynamicString('Right-aligned footer text.'),
      children: P.childList('Page content inside .chrome-content.'),
    },
    required: ['brand', 'title'],
  },
  Login: {
    description: 'A standalone login page: centred title and description above a form box, footer below.',
    props: {
      title: P.dynamicString('Login title.'),
      description: P.dynamicString('One line under the title.'),
      children: P.childList('Form fields and actions.'),
      alt: P.dynamicString('Small trailing note.'),
      footer: P.dynamicString('Footer text.'),
    },
    required: ['title', 'children'],
  },
};

function componentSchema(name, def) {
  const core = {
    type: 'object',
    properties: { component: { const: name }, ...def.props },
    required: ['component', ...(def.required || [])],
  };
  if (!def.checkable) return core;
  return {
    type: 'object',
    allOf: [{ $ref: 'common_types.json#/$defs/Checkable' }, core],
  };
}

const validation = (name, description, args, required) => ({
  type: 'object',
  description,
  properties: {
    '@call': { const: name },
    args: {
      type: 'object',
      properties: args,
      required,
      unevaluatedProperties: false,
    },
  },
  required: ['@call', 'args'],
  returnType: 'validationResult',
});

const FUNCTIONS = {
  required: validation('required', 'Checks that the value is not null, undefined or empty.', {
    value: P.any('The value to check.'),
  }, ['value']),
  regex: validation('regex', 'Checks that the value matches an ECMAScript regular expression (no flags).', {
    value: P.dynamicString('The value.'),
    pattern: P.string('The pattern.'),
  }, ['value', 'pattern']),
  length: validation('length', 'Checks string length constraints.', {
    value: P.dynamicString('The value.'),
    min: P.number('Minimum length.'),
    max: P.number('Maximum length.'),
  }, ['value']),
  numeric: validation('numeric', 'Checks numeric range constraints.', {
    value: P.dynamicNumber('The value.'),
    min: P.number('Minimum.'),
    max: P.number('Maximum.'),
  }, ['value']),
  email: validation('email', 'Checks that the value is an email address.', {
    value: P.dynamicString('The value.'),
  }, ['value']),
  formatString: {
    type: 'object',
    description: 'Interpolates `${/data/path}` and `${functionName()}` expressions into a string.',
    returnType: 'string',
    properties: { '@call': { const: 'formatString' }, args: { type: 'object', properties: { value: P.dynamicString('Template.') }, required: ['value'] } },
    required: ['@call', 'args'],
  },
  formatNumber: {
    type: 'object',
    description: 'Formats a number with locale grouping and fixed decimals.',
    returnType: 'string',
    properties: {
      '@call': { const: 'formatNumber' },
      args: {
        type: 'object',
        properties: { value: P.dynamicNumber('The number.'), decimals: P.number('Decimal places.'), grouping: P.dynamicBoolean('Use grouping separators (default true).') },
        required: ['value'],
      },
    },
    required: ['@call', 'args'],
  },
  formatCurrency: {
    type: 'object',
    description: 'Formats a number as a currency string.',
    returnType: 'string',
    properties: {
      '@call': { const: 'formatCurrency' },
      args: {
        type: 'object',
        properties: { value: P.dynamicNumber('The amount.'), currency: P.dynamicString('ISO 4217 code.'), decimals: P.number('Decimal places.'), grouping: P.dynamicBoolean('Use grouping separators (default true).') },
        required: ['value', 'currency'],
      },
    },
    required: ['@call', 'args'],
  },
  formatDate: {
    type: 'object',
    description: 'Formats a date with a TR35 pattern such as "MMM dd, yyyy" or "HH:mm".',
    returnType: 'string',
    properties: {
      '@call': { const: 'formatDate' },
      args: {
        type: 'object',
        properties: { value: P.dynamicValue('Date string, timestamp or Date.'), format: P.dynamicString('TR35 pattern.') },
        required: ['value', 'format'],
      },
    },
    required: ['@call', 'args'],
  },
  pluralize: {
    type: 'object',
    description: 'Picks the CLDR plural category string for a count; "other" is required.',
    returnType: 'string',
    properties: {
      '@call': { const: 'pluralize' },
      args: {
        type: 'object',
        properties: {
          value: P.dynamicNumber('The count.'),
          zero: P.dynamicString('zero form.'),
          one: P.dynamicString('one form.'),
          two: P.dynamicString('two form.'),
          few: P.dynamicString('few form.'),
          many: P.dynamicString('many form.'),
          other: P.dynamicString('fallback form.'),
        },
        required: ['value', 'other'],
      },
    },
    required: ['@call', 'args'],
  },
  openUrl: {
    type: 'object',
    description: 'Opens a URL in a new tab (requires user activation). Only http(s) URLs are opened.',
    returnType: 'void',
    requiresUserActivation: true,
    properties: { '@call': { const: 'openUrl' }, args: { type: 'object', properties: { url: P.dynamicString('The URL.') }, required: ['url'] } },
    required: ['@call', 'args'],
    allowedCallers: 'rendererOrAgent',
  },
  and: {
    type: 'object',
    description: 'Logical AND of boolean/validation values.',
    returnType: 'boolean',
    properties: { '@call': { const: 'and' }, args: { type: 'object', properties: { values: P.array(P.dynamicBoolean('A value.'), 'Values.') }, required: ['values'] } },
    required: ['@call', 'args'],
  },
  or: {
    type: 'object',
    description: 'Logical OR of boolean/validation values.',
    returnType: 'boolean',
    properties: { '@call': { const: 'or' }, args: { type: 'object', properties: { values: P.array(P.dynamicBoolean('A value.'), 'Values.') }, required: ['values'] } },
    required: ['@call', 'args'],
  },
  not: {
    type: 'object',
    description: 'Logical NOT of a boolean/validation value.',
    returnType: 'boolean',
    properties: { '@call': { const: 'not' }, args: { type: 'object', properties: { value: P.dynamicBoolean('A value.') }, required: ['value'] } },
    required: ['@call', 'args'],
  },
};

const INSTRUCTIONS = `This catalog is Aurora, a themeable UI pattern library. Use these components instead of generic HTML.

1. Layout is Row (horizontal), Column (vertical), Grid (cards) and Card (a panel). Cards never nest: cut the body into sections or use PageSplit.
2. Use Chrome as the surface root for an application page; keep one Chrome per surface. Use Login instead of Chrome for a sign-in page. An embedded surface (a chat message) uses Card or Grid instead - Chrome is a page frame.
3. Text is plain: no markdown, HTML or links. Build strings with the formatString function.
4. Bind dynamic values with {"@path": "/data/path"}; put components in a flat list and reference children by id. The root component must have id "root".
5. Interactive elements take an action: {"event": {"name": "...", "context": {...}}} for the agent, or {"functionCall": {"@call": "openUrl", "args": {...}}} for the renderer.
6. Input components support "@checks": [{"condition": {"@call": "required", "args": {"value": {"@path": "/x"}}}, "message": "..."}].
7. Table columns carry a label (also the mobile card label); rows are an array of objects or a binding to one.
8. Images use the Image component: url is an http(s) URL or a data URL (data:image/png;base64,...). Put base64 only there, never in Text.
9. Send A2UI 1.0 envelopes: {"version":"1.0","createSurface":{"surfaceId":"...","components":[...],"dataModel":{...}}}; updateComponents and updateDataModel wrap the same way. The flat {"type":"createSurface",...} form is legacy and accepted only for compatibility.`;

export function buildCatalog() {
  const components = {};
  for (const [name, def] of Object.entries(COMPONENTS)) components[name] = componentSchema(name, def);
  return {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    $id: AURORA_CATALOG_ID,
    protocolVersion: '1.0',
    title: 'Aurora A2UI Catalog',
    description: 'A2UI components rendered with @randomcodemonkey/aurora.',
    catalogId: AURORA_CATALOG_ID,
    instructions: INSTRUCTIONS,
    components,
    functions: FUNCTIONS,
    $defs: {
      anyComponent: {
        oneOf: Object.keys(components).map((name) => ({ $ref: `#/components/${name}` })),
        discriminator: { propertyName: 'component' },
      },
      anyFunction: {
        oneOf: Object.keys(FUNCTIONS).map((name) => ({ $ref: `#/functions/${name}` })),
      },
      Weight: {
        type: 'number',
        description: 'Relative flex weight inside a Row or Column (like flex-grow).',
      },
    },
  };
}

export const AURORA_COMPONENTS = Object.keys(COMPONENTS);
export const AURORA_FUNCTIONS = Object.keys(FUNCTIONS);
export const AURORA_COMPONENT_INFO = COMPONENTS;
