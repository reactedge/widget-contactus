# Open issue — align widget mount declarations

ContactUs uses the shared RuntimeWidgetOptions internally. Its npm entry
accepts the same public fields as other runtime widgets. The host can omit
bootstrap because ContactUs has no bootstrap requirement. The shared source
interface still requires this property. An omitted property arrives as
undefined in JavaScript.

## Follow-up

- Decide which widgets require bootstrap. Include MegaMenu, which consumes
  navigation items, and ContactUs, which mounts without bootstrap.
- Generate declarations from the shared static and runtime interfaces.
  Keep workspace aliases out of published declarations.
- Consider deriving narrower contract and runtime types from the schemas
  once consumers need them. Keep runtime validation for untrusted input.
- Check packed imports in a strict consumer without ambient declarations.
  Cover missing runtime, optional bootstrap and required menu items.
