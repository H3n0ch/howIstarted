/** Result of the last action: a green line when it worked, a red one when it didn't. */
export function Notice({ text, error }: { text?: string; error?: string }) {
  return (
    <>
      {text && (
        <p className="mb-5 rounded-xl bg-lime-100 px-4 py-3 text-base" role="status">
          {text}
        </p>
      )}
      {error && (
        <p className="mb-5 rounded-xl bg-red-50 px-4 py-3 text-base text-red-800" role="alert">
          {error}
        </p>
      )}
    </>
  );
}
