import test from 'node:test';
import assert from 'node:assert/strict';
import data from '../data/data.json';
import { getExperiences, getSkills, getSocialMedias } from './jsonExercise';

test('getSocialMedias returns all three social URLs', () => {
  const socials = getSocialMedias(data);
  assert.deepEqual(socials, [
    'https://github.com/',
    'https://www.linkedin.com/',
    'https://www.facebook.com/',
  ]);
});

test('getSkills returns two skill areas with nested SkillSet items', () => {
  const skills = getSkills(data);
  assert.equal(skills.length, 2);
  assert.equal(skills[0].Area, 'Programming Language');
  assert.deepEqual(
    skills[0].SkillSet.map((s) => s.Name),
    ['Java', 'C#', 'Python'],
  );
  assert.equal(skills[1].Area, 'Web-Based Application Development');
  assert.equal(skills[1].SkillSet.length, 5);
});

test('getExperiences returns two companies with nested roles', () => {
  const experiences = getExperiences(data);
  assert.equal(experiences.length, 2);
  assert.equal(experiences[0].companyName, 'Demo1 Technologies');
  assert.equal(experiences[0].roles[0].title, 'Full Stack Developer');
  assert.equal(experiences[1].companyName, 'Demo2 Technologies');
  assert.equal(experiences[1].roles[0].title, 'UI Designer');
});