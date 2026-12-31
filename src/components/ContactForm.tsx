import {useTranslationState} from "../state/Translation/useTranslationState.ts";
import {type Ref, useId, useState} from "react";
import {readCategory} from "../services/categoryService.ts";
import type {WidgetViewConfig} from "../bootstrap/config/Config.ts";

type ContactFormState = {
    values: Record<string, string>;
    disabled?: boolean;
    status?: "idle" | "loading" | "success" | "error";
};

type ContactFormActions = {
    onChange: (name: string, value: string) => void;
    onEdit: () => void;
    onSubmit: (category: string) => void;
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
    const {values, disabled, status} = state;
    const {onChange, onEdit, onSubmit} = actions;
    const [initialCategory] = useState(() => readCategory(config.categories));
    return (
        <form
            ref={formRef}
            className="contact"
            onChange={onEdit}
            onSubmit={(e) => {
                e.preventDefault();
                onSubmit(String(new FormData(e.currentTarget).get("category") ?? ""));
            }}
            data-contact-form
        >
            {!!config.categories.length && (
                <div className="contact__field">
                    <label htmlFor={`${formId}-reason`}>{t("Reason")}</label>
                    <select id={`${formId}-reason`} name="category" defaultValue={initialCategory}>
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
