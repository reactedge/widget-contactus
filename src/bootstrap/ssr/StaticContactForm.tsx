import type {Translator} from "../../lib/translate.ts";
import type { SchemaWidgetConfig } from "../config/ConfigSchema.ts";

type Props = { t: Translator; config: Pick<SchemaWidgetConfig["data"], "categories" | "fields"> };

export function StaticContactForm({ config, t }: Props) {
    return (
        <form className="contact" data-contact-form>
            <fieldset disabled>
                {!!config.categories?.length && (
                    <label className="contact__field">
                        {t("Reason")}
                        <select>
                            <option value="">{t("Select")}</option>
                            {config.categories.map(({ value, label }) => (
                                <option key={value} value={value}>{t(label)}</option>
                            ))}
                        </select>
                    </label>
                )}
                {config.fields.map(({ name, label, type, required }) => (
                    <label key={name} className="contact__field">
                        {t(label)}
                        {type === "textarea" ? (
                            <textarea required={required} data-field-name={name} data-contact-field />
                        ) : (
                            <input type={type ?? "text"} required={required} data-field-name={name} data-contact-field />
                        )}
                    </label>
                ))}
                <button type="submit" disabled data-contact-submit>{t("Send")}</button>
            </fieldset>
        </form>
    );
}
