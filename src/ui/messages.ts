import enBundle from "../locales/en.json";
import zhBundle from "../locales/zh.json";

/** UI strings for PdfToMobile. zh is kept as the component default for backwards compatibility. */
export type MsgKey = keyof typeof enBundle.ui;
export type Messages = Record<MsgKey, string>;
export type ShellMessages = typeof enBundle.shell;

export interface LocaleBundle {
  ui: Messages;
  shell: ShellMessages;
}

export const zh: Messages = zhBundle.ui;
export const en: Messages = enBundle.ui;
export { enBundle, zhBundle };

/** Replace `{key}` placeholders in a localized message template. */
export function formatMessage(template: string, params: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    Object.prototype.hasOwnProperty.call(params, key) ? String(params[key]) : match,
  );
}
