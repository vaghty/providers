/**
 * E-Namad trust seal. The markup shape is dictated by e-namad: the anchor must
 * point at their `trustseal` URL and the `<img>` must keep the `code`
 * attribute — their verifier reads it, so it is not decorative boilerplate.
 *
 * The seal artwork is a fixed raster with a light background baked in, so it
 * sits on its own white tile rather than on a surface token; that keeps it
 * legible in dark mode instead of floating as a bright rectangle.
 */
export function TrustSeal() {
  return (
    <a
      referrerPolicy="origin"
      target="_blank"
      rel="noopener"
      href="https://trustseal.enamad.ir/?id=760627&Code=E8N5buagnxEcHaLNkvAZFmjtGfs4I2zp"
      className="inline-flex w-fit rounded-(--radius-md) bg-white p-1.5 transition-opacity duration-(--duration-fast) ease-(--ease) hover:opacity-80"
    >
      <img
        referrerPolicy="origin"
        src="https://trustseal.enamad.ir/logo.aspx?id=760627&Code=E8N5buagnxEcHaLNkvAZFmjtGfs4I2zp"
        alt="نماد اعتماد الکترونیکی"
        loading="lazy"
        // Non-standard attribute required by e-namad's verification script.
        {...{ code: 'E8N5buagnxEcHaLNkvAZFmjtGfs4I2zp' }}
        className="h-auto w-[5.5rem]"
      />
    </a>
  );
}

export default TrustSeal;
