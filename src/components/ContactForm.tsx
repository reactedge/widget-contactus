import type {WidgetConfig} from "../domain/contact.types.ts";

type ContactFormState = {
    values: Record<string, string>;
    category?: string;
    disabled?: boolean;
    status?: "idle" | "loading" | "success" | "error";
};

type ContactFormActions = {
    onChange: (name: string, value: string) => void;
    onCategoryChange?: (value: string) => void;
    onSubmit: () => void;
};

type ContactFormProps = {
    config: WidgetConfig;
    state: ContactFormState;
    actions?: ContactFormActions;
};

export function ContactForm({
        config,
        state,
        actions,
    }: ContactFormProps) {
    const {values, category, disabled, status} = state;
    const onChange = actions?.onChange;
    const onCategoryChange = actions?.onCategoryChange;
    const onSubmit = actions?.onSubmit;
    return (
        <form
            className="contact"
            onSubmit={onSubmit && ((e) => {
                e.preventDefault();
                onSubmit();
            })}
            data-contact-form
        >
            {config.categories && (
                <div className="contact__field">
                    <label>Reason</label>
                    <select
                        disabled={!actions} value={actions ? category || "" : undefined}
                        onChange={onCategoryChange && ((e) => onCategoryChange(e.target.value))}
                    >
                        <option value="">Select</option>
                        {config.categories.map((c) => (
                            <option key={c.value} value={c.value}>
                                {c.label}
                            </option>
                        ))}
                    </select>
                </div>
            )}

            {config.fields.map((field) => (
                <div key={field.name} className="contact__field">
                    <label>{field.label}</label>

                    {field.type === "textarea" ? (
                        <textarea required={field.required}
                            disabled={!actions} value={actions ? values[field.name] || "" : undefined}
                            onChange={onChange && ((e) =>
                                onChange(field.name, e.target.value)
                            )}
                            data-field-name={field.name}
                            data-contact-field
                        />
                    ) : (
                        <input type={field.type || "text"}
                            required={field.required}
                            disabled={!actions} value={actions ? values[field.name] || "" : undefined}
                            onChange={onChange && ((e) =>
                                onChange(field.name, e.target.value)
                            )}
                            data-field-name={field.name}
                            data-contact-field
                        />
                    )}
                </div>
            ))}

            <button type="submit" disabled={disabled} data-contact-submit>
                {status === "loading" ? "Sending…" : "Send"}
            </button>
        </form>
    );
}
