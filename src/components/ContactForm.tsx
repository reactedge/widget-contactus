import {useTranslationState} from "../state/Translation/useTranslationState.ts";
import {type Ref, useId} from "react";
import type {WidgetViewConfig} from "../bootstrap/config/Config.ts";

type ContactFormState = {
    values: Record<string, string>;
    category?: string;
    disabled?: boolean;
    status?: "idle" | "loading" | "success" | "error";
};

type ContactFormActions = {
    onEdit: () => void;
    onChange: (name: string, value: string) => void;
    onCategoryChange?: (value: string) => void;
    onSubmit: () => void;
};

type ContactFormProps = {
    formRef: Ref<HTMLFormElement>;
    config: WidgetViewConfig["data"];
    state: ContactFormState;
    actions: ContactFormActions;
};

export function ContactForm({
        formRef,
        config,
        state,
        actions,
    }: ContactFormProps) {
    const {t} = useTranslationState();
    const formId = useId();
    const {values, category, disabled, status} = state;
    const {onChange, onCategoryChange, onSubmit} = actions;
    return (
        <form
            ref={formRef}
            onChange={actions.onEdit}
            className="contact"
            onSubmit={(e) => {
                e.preventDefault();
                onSubmit();
            }}
            data-contact-form
        >
            {!!config.categories?.length && onCategoryChange && (
                <div className="contact__field">
                    <label htmlFor={`${formId}-reason`}>{t("Reason")}</label>
                    <select id={`${formId}-reason`}
                        value={category || ""}
                        onChange={(e) => onCategoryChange(e.target.value)}
                    >
                        <option value="">{t("Select")}</option>
                        {config.categories.map((c) => (
                            <option key={c.value} value={c.value}>
                                {t(c.label)}
                            </option>
                        ))}
                    </select>
                </div>
            )}

            {config.fields.map((field) => (
                <div key={field.name} className="contact__field">
                    <label htmlFor={`${formId}-field-${field.name}`}>{t(field.label)}</label>

                    {field.type === "textarea" ? (
                        <textarea id={`${formId}-field-${field.name}`} required={field.required}
                            value={values[field.name] || ""}
                            onChange={(e) =>
                                onChange(field.name, e.target.value)
                            }
                            data-field-name={field.name}
                            data-contact-field
                        />
                    ) : (
                        <input id={`${formId}-field-${field.name}`} type={field.type || "text"}
                            required={field.required}
                            value={values[field.name] || ""}
                            onChange={(e) =>
                                onChange(field.name, e.target.value)
                            }
                            data-field-name={field.name}
                            data-contact-field
                        />
                    )}
                </div>
            ))}

            {status === "error" && (
                <p role="alert" className="contact__error">
                    {t("We couldn’t send your enquiry. Please complete verification and try again.")}
                </p>
            )}
            <button type="submit" disabled={disabled} data-contact-submit>
                {t(status === "loading" ? "Sending…" : "Send")}
            </button>
        </form>
    );
}
