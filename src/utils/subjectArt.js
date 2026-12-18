// Group name → the 3D subject picture under /public/fan. Shared by the group
// cards and the attendance lesson strip so one subject always wears one image.
const SUBJECT_ART = [
  [/ielts|sat|toefl|cefr/i, "ielts"],
  [/ingliz|english|rus|nemis|arab|koreys|turk|xitoy|til|language/i, "ingliz"],
  [/matem|algebra|geometr|math|olimp/i, "matematika"],
  [/python|frontend|backend|react|java|dastur|it\b|kompyuter|web|program/i, "dasturlash"],
  [/fizik|physic/i, "fizika"],
  [/kimyo|chem/i, "kimyo"],
  [/biolog/i, "biologiya"],
  [/rasm|art|dizayn|design|chizm/i, "rasm"],
];

export function subjectArt(name) {
  const hit = SUBJECT_ART.find(([re]) => re.test(name || ""));
  return hit ? hit[1] : "ielts";
}

export function subjectArtUrl(name) {
  return `/fan/${subjectArt(name)}.webp`;
}
