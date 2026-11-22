
function Input({ label, name, value, onChange, onBlur, error }) {
  return (
    <div className="input-group">
      <label htmlFor={name}>{label}</label>

      <input
        type="text"
        id={name}
        name={name}
        value={value}
        onChange={onChange}
        onBlur={onBlur}
        placeholder={`Enter your ${label}`}
        className={error ? "input-error" : ""}
      />

      {error && <p className="error">{error}</p>}
    </div>
  );
}

export default Input;






