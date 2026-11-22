
import React, { useState } from "react";
import Input from "./Input";

function Form() {
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    phone: "",
    email: "",
  });

  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  function validateField(name, value) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const phoneRegex = /^\+?[0-9\s()-]{8,20}$/;
    const digits = value.replace(/\D/g, "");

    if (!value.trim()) {
      return `${name === "firstName" ? "First name" :
        name === "lastName" ? "Last name" :
        name === "phone" ? "Phone" : "Email"} required`;
    }

    if (name === "email" && !emailRegex.test(value)) {
      return "Invalid email";
    }

    if (
      name === "phone" &&
      (!phoneRegex.test(value) || digits.length < 8 || digits.length > 15)
    ) {
      return "Invalid phone number";
    }

    return "";
  }

  function handleChange(e) {
    const { name, value } = e.target;

    setFormData((prev) => ({ ...prev, [name]: value }));

    if (touched[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: validateField(name, value),
      }));
    }
  }

  function handleBlur(e) {
    const { name, value } = e.target;

    setTouched((prev) => ({ ...prev, [name]: true }));
    setErrors((prev) => ({
      ...prev,
      [name]: validateField(name, value),
    }));
  }

  function handleSubmit(e) {
    e.preventDefault();

    const newErrors = {};
    Object.keys(formData).forEach((name) => {
      newErrors[name] = validateField(name, formData[name]);
    });

    setErrors(newErrors);
    setTouched({
      firstName: true,
      lastName: true,
      phone: true,
      email: true,
    });

    if (Object.values(newErrors).every((error) => error === "")) {
      alert("Form submitted successfully!");
    }
  }

  return (
    <div className="form-container">
      <h1>Registration Form</h1>
      <p className="subtitle">Please fill in your information</p>

      <form onSubmit={handleSubmit} noValidate>
        <Input label="First Name" name="firstName" value={formData.firstName}
          onChange={handleChange} onBlur={handleBlur} error={errors.firstName} />

        <Input label="Last Name" name="lastName" value={formData.lastName}
          onChange={handleChange} onBlur={handleBlur} error={errors.lastName} />

        <Input label="Phone" name="phone" value={formData.phone}
          onChange={handleChange} onBlur={handleBlur} error={errors.phone} />

        <Input label="Email" name="email" value={formData.email}
          onChange={handleChange} onBlur={handleBlur} error={errors.email} />

        <button type="submit">Submit</button>
      </form>
    </div>
  );
}

export default Form;



