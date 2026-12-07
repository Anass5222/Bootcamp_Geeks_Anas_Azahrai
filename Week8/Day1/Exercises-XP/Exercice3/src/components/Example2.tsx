import { Component } from 'react';
import data from '../data/data.json';
import { getSkills } from '../utils/jsonExercise';

class Example2 extends Component {
  render() {
    const skills = getSkills(data);

    return (
      <div className="border rounded bg-white p-4 space-y-4">
        {skills.map((skillGroup) => (
          <div key={skillGroup.Area}>
            <p className="fw-bold mb-2">{skillGroup.Area}</p>
            <ul className="list-disc ps-4 mb-0 space-y-1">
              {skillGroup.SkillSet.map((skill) => (
                <li key={skill.Name}>{skill.Name}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    );
  }
}

export default Example2;