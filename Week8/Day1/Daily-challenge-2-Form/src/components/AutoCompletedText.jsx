import { Component } from 'react';
import countries from '../countries';
import './AutoCompletedText.css';

export default class AutoCompletedText extends Component {
  constructor(props) {
    super(props);
    this.state = {
      suggestions: [],
      text: '',
    };
  }

  onTextChanged = (e) => {
    const value = e.target.value;
    let suggestions = [];
    if (value.length > 0) {
      const lower = value.toLowerCase();
      suggestions = countries
        .slice()
        .sort()
        .filter((country) => country.toLowerCase().startsWith(lower));
    }
    this.setState({ suggestions, text: value });
  };

  suggestionSelected(value) {
    this.setState({
      text: value,
      suggestions: [],
    });
  }

  renderSuggestions() {
    const { suggestions } = this.state;
    if (suggestions.length === 0) {
      return null;
    }

    return (
      <ul className="autocomplete-list">
        {suggestions.map((item) => (
          <li key={item}>
            <button
              type="button"
              className="autocomplete-item"
              onClick={() => this.suggestionSelected(item)}
            >
              {item}
            </button>
          </li>
        ))}
      </ul>
    );
  }

  render() {
    const { text, suggestions } = this.state;
    return (
      <div className="autocomplete-wrapper">
        <div className="autocomplete-card">
          <div className="autocomplete-body">
            <h1>Auto Completed</h1>
            <input
              type="text"
              value={text}
              onChange={this.onTextChanged}
              placeholder="Search for a country..."
            />
            {this.renderSuggestions()}
          </div>
          <div className="autocomplete-footer">
            Suggestions: {suggestions.length}
          </div>
        </div>
      </div>
    );
  }
}