import { Component } from 'react';
import data from '../data/data.json';
import { getSocialMedias } from '../utils/jsonExercise';

class Example1 extends Component {
  render() {
    const socialMedias = getSocialMedias(data);

    return (
      <div className="border rounded bg-white p-4">
        <ul className="list-disc ps-4 mb-0 space-y-1">
          {socialMedias.map((url) => (
            <li key={url}>{url}</li>
          ))}
        </ul>
      </div>
    );
  }
}

export default Example1;