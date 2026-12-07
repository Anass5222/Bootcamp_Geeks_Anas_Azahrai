import { Component } from 'react';
import data from '../data/data.json';
import { getExperiences } from '../utils/jsonExercise';

class Example3 extends Component {
  render() {
    const experiences = getExperiences(data);

    return (
      <div className="border rounded bg-white p-4 space-y-5">
        {experiences.map((exp, index) => (
          <div key={`${exp.companyName}-${index}`} className="space-y-2">
            <div>
              <img
                src={exp.logo}
                alt={exp.companyName}
                width={150}
                height={150}
                className="d-block mb-2"
              />
              <a
                href={exp.url}
                target="_blank"
                rel="noreferrer"
                className="text-decoration-underline"
              >
                {exp.companyName}
              </a>
            </div>

            {exp.roles.map((role, roleIndex) => (
              <div
                key={`${exp.companyName}-${role.title}-${roleIndex}`}
                className="space-y-1"
              >
                <p className="fw-bold mb-1">{role.title}</p>
                <p className="mb-1">
                  {role.startDate} {role.location}
                </p>
                <p className="mb-0">{role.description}</p>
              </div>
            ))}
          </div>
        ))}
      </div>
    );
  }
}

export default Example3;