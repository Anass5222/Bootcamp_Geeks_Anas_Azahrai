
import React from "react";

const FormComponent = ({ formData, handleChange, handleSubmit }) => {
  return (
    <div className="container">

      {/* Form */}
      <form onSubmit={handleSubmit}>

        <div className="form-header">
          <h1>Sample form</h1>
        </div>

        <div className="form-body">

          {/* First Name */}
          <input
            type="text"
            name="firstName"
            placeholder="First Name"
            value={formData.firstName}
            onChange={handleChange}
          />

          {/* Last Name */}
          <input
            type="text"
            name="lastName"
            placeholder="Last Name"
            value={formData.lastName}
            onChange={handleChange}
          />

          {/* Age */}
          <input
            type="number"
            name="age"
            placeholder="Age"
            value={formData.age}
            onChange={handleChange}
          />

          {/* Gender */}
          <div className="gender">
            <label>
              <input
                type="radio"
                name="gender"
                value="male"
                checked={formData.gender === "male"}
                onChange={handleChange}
              />
              Male
            </label>

            <label>
              <input
                type="radio"
                name="gender"
                value="female"
                checked={formData.gender === "female"}
                onChange={handleChange}
              />
              Female
            </label>
          </div>

          {/* Destination */}
          <div className="destination">
            <strong>Select your destination</strong>

            <select
              name="destination"
              value={formData.destination}
              onChange={handleChange}
            >
              <option value="">-- Please Choose a destination --</option>
              <option value="Japan">Japan</option>
              <option value="Brazil">Brazil</option>
              <option value="Thailand">Thailand</option>
              <option value="Canada">Canada</option>
            </select>
          </div>

          {/* Dietary restrictions */}
          <div className="dietary">
            <strong>Dietary restrictions:</strong>

            <label>
              <input
                type="checkbox"
                name="nutsFree"
                checked={formData.nutsFree}
                onChange={handleChange}
              />
              Nuts free
            </label>

            <label>
              <input
                type="checkbox"
                name="lactoseFree"
                checked={formData.lactoseFree}
                onChange={handleChange}
              />
              Lactose free
            </label>

            <label>
              <input
                type="checkbox"
                name="vegan"
                checked={formData.vegan}
                onChange={handleChange}
              />
              Vegan
            </label>
          </div>

          <button type="submit">Submit</button>

        </div>
      </form>

      {/* Entered Information */}
      <div className="result">

        <h2>Entered information:</h2>

        <p>
          <em>Your name:</em> {formData.firstName} {formData.lastName}
        </p>

        <p>
          <em>Your age:</em> {formData.age}
        </p>

        <p>
          <em>Your gender:</em> {formData.gender}
        </p>

        <p>
          <em>Your destination:</em> {formData.destination}
        </p>

        <p>
          <em>Your dietary restrictions:</em>
        </p>

        <div className="restrictions">
          <p>Nuts free : {formData.nutsFree ? "Yes" : "No"}</p>

          <p>Lactose free : {formData.lactoseFree ? "Yes" : "No"}</p>

          <p>Vegan meal : {formData.vegan ? "Yes" : "No"}</p>
        </div>

      </div>
    </div>
  );
};

export default FormComponent;

