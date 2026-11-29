import type { PipeTransform } from '@angular/core';
import { Pipe } from '@angular/core';

import type { ImageElement } from '../../../interfaces/final-object.interface';

import { splitOrTerms } from '../common/or-search';
import { folderTagOf } from '../common/folder-tag';
import { SourceFolderService } from '../components/statistics/source-folder.service';

type SearchType = 'folder' | 'file' | 'tag' | 'notes';

@Pipe({
  standalone: false,
  name: 'fileSearchPipe'
})
export class FileSearchPipe implements PipeTransform {

  constructor(
    private sourceFolderService: SourceFolderService
  ) { }

  /**
   * Return only items that match search string
   * @param finalArray
   * @param arrOfStrings    {string}  the search string array
   * @param renderTrigger   {boolean} that is flipped just to trigger an pipe update
   * @param union           {boolean} whether it's a union or intersection
   * @param searchType      {SearchType}
   * @param exclude         {boolean} whether excluding results that contain the word
   * @param manualTags      {boolean}
   * @param autoFileTags    {boolean}
   * @param autoFolderTags  {boolean}
   * @param recursive       {boolean} folder search only: match subfolders too, not just the exact folder
   * @param strict          {boolean} folder search only: match the whole folder name exactly, rather than as a substring (e.g. "kuzu" won't match "kuzu_v0-love")
   */
  transform(
    finalArray: ImageElement[],
    arrOfStrings?: string[],
    renderTrigger?: boolean,
    union?: boolean,
    searchType?: SearchType,
    exclude?: boolean,
    manualTags?: boolean,
    autoFileTags?: boolean,
    autoFolderTags?: boolean,
    recursive?: boolean,
    strict?: boolean
  ): ImageElement[] {

    if (arrOfStrings.length === 0) {
      return finalArray;
    } else {

      return finalArray.filter((item) => {

        // exact prefix match -- used by the "view folder" right-click action
        // (`showOnlyThisFolderNow`), which passes the video's full `partialPath`
        // as a single term; unrelated to the `recursive` flag below
        if (arrOfStrings[0].startsWith('/')) {
          return item.partialPath.startsWith(arrOfStrings[0]);
        }

        // whether the video matches one search word (`item` is the video)
        const matchesWord = (element: string): boolean => {

          let searchString = '';
          if (searchType === 'folder') {
            // By default, each term matches as a SUBSTRING of a folder name
            // (e.g. "kuzu" matches a folder named "kuzu_v0-love"), evaluated
            // per whole segment (not the raw joined path, so segment
            // boundaries are still respected). `strict` requires the term to
            // equal the whole segment name exactly instead.
            // Recursive: matches any segment in the path (an ancestor at any
            // depth). Non-recursive: only the direct parent folder (last
            // segment) is checked.
            const term = element.toLowerCase();

            // A term with a slash is a path, not a folder name -- typed that way, or added by the
            // "view folder" right-click action after another term was already there. It can never
            // match a single segment, so look for it in the whole path.
            if (term.includes('/')) {
              return item.partialPath.toLowerCase().includes(term);
            }

            const segments = item.partialPath.split('/').filter(Boolean);
            const segmentMatches = (s: string) => strict ? s.toLowerCase() === term : s.toLowerCase().includes(term);
            return recursive
              ? segments.some(segmentMatches)
              : segments.length > 0 && segmentMatches(segments[segments.length - 1]);

          } else if (searchType === 'file') {
            searchString = item.fileName;

          } else if (searchType === 'notes') {
            searchString = item.notes || '';

          } else if (searchType === 'tag') {
            if (manualTags && item.tags) {
              searchString += item.tags.join(' ');
            }
            if (autoFileTags) {
              searchString += ' ' + item.cleanName;
            }
            if (autoFolderTags) {
              searchString += ' ' + folderTagOf(item, this.sourceFolderService.selectedSourceFolder);
            }
          }

          return searchString.toLowerCase().indexOf(element.toLowerCase()) !== -1;
        };

        // a search word with `OR` in it (`kuzu OR alpha`) matches if any of its parts does
        let matchFound = 0;
        arrOfStrings.forEach(element => {
          if (splitOrTerms(element).some(matchesWord)) {
            matchFound++;
          }
        });

        if (exclude) {
          return matchFound === 0;
        } else if (union) {
          // at least one filter exists in searched string
          return matchFound > 0;
        } else {
          // every filter exits in searched string
          return matchFound === arrOfStrings.length;
        }

      });
    }
  }

}
