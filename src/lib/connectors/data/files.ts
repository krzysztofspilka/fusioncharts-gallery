import type { Connector, ConnectorSection } from "@/lib/connectors/types";

/** A source a web page can read by itself: nothing secret is needed there. */
const inBrowser = (name: string, how: string, via: string, docs: string): Connector => ({ name, how, route: "browser", via, docs });

/** A source behind a secret token or a sign-in: the reader's server reads it, and the page gets JSON. */
const onServer = (name: string, how: string, via: string, docs: string): Connector => ({ name, how, route: "server", via, docs });

/**
 * Where files and sheets live. A sheet or a bucket is read from the page only when it is public, or when the reader
 * hands the file over. Anything behind a token or a sign-in goes through the reader's server.
 */
export const FILES: ConnectorSection = {
  id: "files",
  title: "Files and spreadsheets",
  groups: [
    {
      title: "Spreadsheets",
      items: [
        { ...inBrowser("Google Sheets, published", "The owner publishes the sheet and the page fetches it as CSV", "a published CSV link", "https://support.google.com/docs/answer/183965"), page: "google-sheets-published" },
        inBrowser("Google Sheets, queried", "The page asks the sheet for the rows it needs", "the Visualization query endpoint", "https://developers.google.com/chart/interactive/docs/spreadsheets"),
        inBrowser("Google Sheets API", "The page reads a public sheet with an API key", "the Sheets API", "https://developers.google.com/workspace/sheets/api/reference/rest/v4/spreadsheets.values/get"),
        inBrowser("Excel file", "The reader drops a workbook on the page and it is read there", "SheetJS", "https://docs.sheetjs.com/docs/solutions/input/"),
        onServer("Excel in OneDrive or SharePoint", "Your server reads ranges and tables from the workbook", "Microsoft Graph", "https://learn.microsoft.com/en-us/graph/api/resources/excel"),
        inBrowser("Excel add-in", "A page in Excel's task pane reads the open workbook", "the Office JavaScript API", "https://learn.microsoft.com/en-us/office/dev/add-ins/excel/excel-add-ins-overview"),
        inBrowser("Apple Numbers", "Export the sheet as CSV and the page parses it", "SheetJS", "https://docs.sheetjs.com/docs/miscellany/formats/"),
        inBrowser("LibreOffice Calc", "Save the sheet as CSV and the page parses it", "Papa Parse", "https://help.libreoffice.org/latest/en-US/text/scalc/guide/csv_files.html"),
        onServer("Airtable", "Your server reads the records with a token", "the Airtable Web API", "https://airtable.com/developers/web/api/introduction"),
        onServer("Notion databases", "Your server queries the rows with an integration token", "the Notion API", "https://developers.notion.com/reference/query-a-data-source"),
        onServer("Smartsheet", "Your server reads the rows with an access token", "the Smartsheet API", "https://developers.smartsheet.com/api/smartsheet/introduction"),
        onServer("Superhuman Docs (formerly Coda)", "Your server reads the table rows with a token", "the Docs API", "https://docs.superhuman.com/developers/apis/v1"),
        onServer("Baserow", "Your server reads the rows with a database token", "the Baserow REST API", "https://baserow.io/user-docs/database-api"),
        onServer("NocoDB", "Your server reads the rows with an API token", "the NocoDB REST API", "https://nocodb.com/docs/apis"),
        onServer("Grist", "Your server reads the rows with an API key", "the Grist REST API", "https://support.getgrist.com/api/"),
        onServer("Zoho Sheet", "Your server reads the rows with an OAuth token", "the Zoho Sheet Data API", "https://www.zoho.com/sheet/help/api/v2/"),
      ],
    },
    {
      title: "From the reader",
      items: [
        { ...inBrowser("A file from disk", "The reader picks or drops a file, and it never leaves the page", "the File API", "https://developer.mozilla.org/en-US/docs/Web/API/File_API/Using_files_from_web_applications"), page: "file-from-disk" },
        { ...inBrowser("A paste from a spreadsheet", "The reader copies cells and pastes them into the page", "the paste event", "https://developer.mozilla.org/en-US/docs/Web/API/Element/paste_event"), page: "paste-from-a-spreadsheet" },
        inBrowser("Microsoft Access file", "The page reads a database file the reader picks", "mdb-reader", "https://github.com/andipaetzold/mdb-reader"),
      ],
    },
    {
      title: "Lists and tables",
      items: [
        onServer("SharePoint lists", "Your server reads the list items as JSON", "Microsoft Graph", "https://learn.microsoft.com/en-us/graph/api/listitem-list"),
        onServer("Microsoft Lists", "Your server reads them as it reads SharePoint lists", "Microsoft Graph", "https://learn.microsoft.com/en-us/graph/api/resources/list"),
        onServer("Microsoft Dataverse", "Your server reads table rows as OData JSON", "the Dataverse Web API", "https://learn.microsoft.com/en-us/power-apps/developer/data-platform/webapi/query/overview"),
        inBrowser("Google Apps Script", "A script attached to a sheet serves JSON that the page loads", "the Content Service", "https://developers.google.com/apps-script/guides/content"),
      ],
    },
    {
      title: "Cloud storage",
      items: [
        inBrowser("Amazon S3", "The page fetches a public object once the bucket allows it", "a CORS rule", "https://docs.aws.amazon.com/AmazonS3/latest/userguide/cors.html"),
        inBrowser("Google Cloud Storage", "The page fetches a public object once the bucket allows it", "a CORS rule", "https://docs.cloud.google.com/storage/docs/cross-origin"),
        inBrowser("Azure Blob Storage", "The page fetches a public blob once CORS rules are set", "a CORS rule", "https://learn.microsoft.com/en-us/rest/api/storageservices/cross-origin-resource-sharing--cors--support-for-the-azure-storage-services"),
        inBrowser("Cloudflare R2", "The page fetches from a public bucket once CORS is set", "a CORS rule", "https://developers.cloudflare.com/r2/buckets/cors/"),
        inBrowser("Backblaze B2", "The page fetches a public file once the bucket allows it", "a CORS rule", "https://www.backblaze.com/docs/cloud-storage-cross-origin-resource-sharing-rules"),
        inBrowser("DigitalOcean Spaces", "The page fetches a public file once CORS is configured", "a CORS rule", "https://docs.digitalocean.com/products/spaces/how-to/configure-cors/"),
        inBrowser("Cloud Storage for Firebase", "The page gets a download address and fetches it once CORS is set", "Firebase JS SDK", "https://firebase.google.com/docs/storage/web/download-files"),
        inBrowser("GitHub raw files", "The page fetches a file straight from a public repository", "fetch", "https://docs.github.com/en/rest/repos/contents"),
        inBrowser("Your own site or a CDN", "The page fetches a file from its own site or an open CDN", "fetch", "https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS"),
        onServer("Dropbox", "Your server downloads the file with a token", "the Dropbox API", "https://www.dropbox.com/developers/documentation/http/documentation"),
        onServer("Box", "Your server downloads the file with a token", "the Box API", "https://developer.box.com/guides/downloads/file"),
        onServer("OneDrive", "Your server asks for a short-lived download link", "Microsoft Graph", "https://learn.microsoft.com/en-us/graph/api/driveitem-get-content"),
        onServer("Google Drive", "Your server downloads the file with a token", "the Drive API", "https://developers.google.com/workspace/drive/api/guides/manage-downloads"),
        onServer("SFTP", "Your server downloads the file and sends its rows as JSON", "ssh2-sftp-client", "https://github.com/theophilusx/ssh2-sftp-client"),
      ],
    },
  ],
};
