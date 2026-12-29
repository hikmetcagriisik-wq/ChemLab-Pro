'use strict';
const example=()=>({format:'chemlab.archive-review.1',checkedAt:'2026-10-15T14:00:00Z',target:413,
 structure:{files:4,unique:3,copies:1,readable:2,locked:1,invalid:1},
 coverage:{files:4,uniqueWorkbooks:3,sheets:5,eligible:3,eligibleWithPackaging:0,eligibleWithRoundedTotal:0,patterns:2,parseErrors:0,
 skippedWorkbooks:1,hiddenSheets:1,unresolvedSheets:0,rejectedSheets:3,badFormulaOrCell:1,outsideLimits:1,eligibleUsingCachedValues:2,
 patternsWithoutFormulas:1,formulaInputs:1,formulaTotalOnly:1,directCells:1,patternsWithDirectInputs:1,excluded:{missingHeader:1,ambiguous:1}}});
function comparisonExample(){
 const counts=Object.fromEntries([
  'local','remote','imported','issues','matchedBooks','matchedIssues',
  'remoteTabs','unreadableTabs','ambiguousTabs','contentEqualBooks','fullyMatchedBooks','sameTabList',
  'differentTabList','unreadableIndex','sharedTabs','localExtraTabs','remoteExtraTabs','localUnmatched',
  'remoteUnmatched','ambiguousLocal','ambiguousRemote','possibleMoved','valuesNumericOnly','candidateNumericOnly',
  'invalidResults','outsideBounds','unreadableParts','ambiguousNameCandidates','fullVisible','hiddenMatched',
  'outsideSearch','unknownExtent','valuesUnclassified','valuesStructure','valuesTextAndNumber','valuesWhitespaceOnly',
  'valuesTextOnly','valuesEqual','valuesDifferent','valuesUnavailable','candidateEqual','candidateDifferent',
  'candidateUnavailable','candidateSameTabs','candidateSharedTabs','candidateDifferentTabs','candidateUnreadable','remoteUnmatchedTabs'
 ].map(k=>[k,0]));
 Object.assign(counts,{local:8,remote:8,imported:7,issues:1,matchedBooks:6,matchedIssues:1,
  remoteTabs:12,sameTabList:6,sharedTabs:10,localUnmatched:1,remoteUnmatched:1,remoteUnmatchedTabs:2,
  possibleMoved:1,candidateSameTabs:1,candidateSharedTabs:2,candidateEqual:2,
  valuesEqual:9,fullVisible:8,hiddenMatched:1,valuesDifferent:1,valuesNumericOnly:1,contentEqualBooks:5,fullyMatchedBooks:4});
 return {format:'chemlab.archive-comparison.1',checkedAt:'2026-10-15T14:00:00.000Z',counts};
}
module.exports={example,comparisonExample};
