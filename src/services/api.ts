import { Visitor, VisitorFormData, User } from '../types';
import { toast } from 'react-hot-toast';

const GAS_API_URL = 'https://script.google.com/macros/s/AKfycbyKJxoGHhlGjkiAUEenbxT3KeHIGH0myl_Ot5pLP1ARNDpmHmsa9IGCq6nUh-sKv3_wSA/exec';
const VISITOR_SHEET = 'Visitor';
const LOGIN_SHEET = 'Login';

export const visitorService = {
  async getVisitors(): Promise<Visitor[]> {
    try {
      const response = await fetch(`${GAS_API_URL}?sheet=${VISITOR_SHEET}`);
      const result = await response.json();
      
      if (!result.success) throw new Error(result.error);
      
      // Skip the title and header rows (Rows 1-3)
      // Data starts at Row 4 (Index 3)
      const allRows = result.data || [];
      const rows = allRows.slice(3);
      
      const safeIsoDate = (val: any) => {
        if (!val) return undefined;
        if (val instanceof Date) return isNaN(val.getTime()) ? undefined : val.toISOString();

        const raw = val.toString().trim();
        const match = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:,?\s*(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?)?/i);

        if (match) {
          const first = Number(match[1]);
          const second = Number(match[2]);
          const year = Number(match[3]);
          let hour = Number(match[4] || 0);
          const minute = Number(match[5] || 0);
          const secondPart = Number(match[6] || 0);
          const meridiem = match[7]?.toUpperCase();

          if (meridiem === 'PM' && hour < 12) hour += 12;
          if (meridiem === 'AM' && hour === 12) hour = 0;

          const firstHasLeadingZero = match[1].length > 1 && match[1].startsWith('0');
          const useDayFirst = first > 12 || (first <= 12 && second <= 12 && firstHasLeadingZero);
          const day = useDayFirst ? first : second;
          const month = useDayFirst ? second : first;
          const parsed = new Date(year, month - 1, day, hour, minute, secondPart);

          if (!isNaN(parsed.getTime())) return parsed.toISOString();
        }

        const date = new Date(raw);
        return isNaN(date.getTime()) ? undefined : date.toISOString();
      };

      const getDirectDriveUrl = (url: string | null) => {
        if (!url || typeof url !== 'string') return null;
        const trimmed = url.trim();
        if (!trimmed || trimmed === '') return null;
        
        if (trimmed.includes('drive.google.com')) {
          // Extract ID from various Drive URL formats (file/d/ID, uc?id=ID, open?id=ID, etc.)
          // IDs are typically 33 characters long and contain alphanumeric, underscores, and hyphens
          const idMatch = trimmed.match(/[-\w]{25,}/);
          if (idMatch) {
            // Using the most reliable direct link format for Google Drive images
            return `https://lh3.googleusercontent.com/d/${idMatch[0]}`;
          }
        }
        return trimmed;
      };

      // Use a more efficient mapping and filtering
      const processedVisitors: Visitor[] = [];
      
      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        if (!row || row.length < 3) continue;

        const visitorName = row[2]?.toString().trim();
        if (!visitorName || visitorName === 'VISITOR NAME' || visitorName === '') continue;

        const status = row[8]?.toString().toUpperCase() === 'OUT' ? 'OUT' : 'IN';
        
        processedVisitors.push({
          id: row[0]?.toString() || `v-${i + 4}`,
          timestamp: safeIsoDate(row[1]) || new Date().toISOString(),
          visitorName: visitorName,
          contactNo: row[3]?.toString() || '',
          company: row[4]?.toString() || '',
          purpose: row[5]?.toString() || '',
          meetingPerson: row[6]?.toString() || '',
          remark: row[7]?.toString() || '',
          status: status as 'IN' | 'OUT',
          visitStatus: row[12]?.toString() as any || 'Pending',
          exitTime: safeIsoDate(row[9]),
          finalRemark: row[10]?.toString() || '',
          entryBy: row[13]?.toString() || '',
          photo: getDirectDriveUrl(row[11]?.toString() || null),
          rowIndex: i + 4
        });
      }

      return processedVisitors;
    } catch (error) {
      console.error('Error fetching visitors:', error);
      throw error;
    }
  },

  async saveVisitor(data: VisitorFormData): Promise<any> {
    try {
      let photoUrl = '';
      
      // 1. Handle File Upload if photo exists
      if (data.photo && data.photo.startsWith('data:image')) {
        console.log('Attempting to upload photo to Drive...');
        
        // Strip the base64 prefix
        const base64Data = data.photo.split(',')[1];
        
        try {
          // Log size for debugging
          console.log(`Photo base64 size: ${(base64Data.length / 1024).toFixed(2)} KB`);
          
          // Use JSON for the upload to handle large base64 strings more reliably
          const uploadRes = await fetch(GAS_API_URL, {
            method: 'POST',
            headers: {
              'Content-Type': 'text/plain;charset=utf-8',
            },
            body: JSON.stringify({
              action: 'uploadFile',
              base64Data: base64Data,
              fileName: `Visitor_${data.visitorName.replace(/\s+/g, '_')}_${Date.now()}.jpg`,
              mimeType: 'image/jpeg',
              folderId: '1b2g7N4dtBXcWZPCKTdM0JzuNQNDYUpPj'
            })
          });
          
          if (!uploadRes.ok) {
            throw new Error(`HTTP error! status: ${uploadRes.status}`);
          }
          
          const uploadResult = await uploadRes.json();
          console.log('Upload result from GAS:', uploadResult);
          
          if (uploadResult.success) {
            photoUrl = uploadResult.fileUrl;
            console.log('Photo uploaded successfully. URL:', photoUrl);
          } else {
            const errorMsg = uploadResult.error || uploadResult.message || 'Unknown error';
            console.error('Photo upload failed in GAS:', errorMsg);
            toast.error(`Photo upload failed: ${errorMsg}. Continuing with entry...`);
          }
        } catch (uploadErr) {
          console.error('Network error during photo upload:', uploadErr);
          toast.error('Network error uploading photo. Continuing with entry...');
        }
      }

      // 2. Insert Row
      const timestamp = new Date().toLocaleString();
      const id = Math.random().toString(36).substr(2, 9).toUpperCase();
      const rowData = [
        id,               // 0: ID (Col A)
        timestamp,        // 1: TIMESTAMP (Col B)
        data.visitorName, // 2: VISITOR NAME (Col C)
        data.contactNo,   // 3: CONTACT NO (Col D)
        data.company,     // 4: ADDRESS/COMPANY NAME (Col E)
        data.purpose,     // 5: PURPOSE (Col F)
        data.meetingPerson, // 6: MEETING PERSON NAME (Col G)
        data.remark,      // 7: REMARK IF ANY (Col H)
        'IN',             // 8: STATUS (Col I)
        '',               // 9: EXIT TIME (Col J)
        '',               // 10: REMARK (Col K)
        photoUrl || '',   // 11: IMAGE URL (Col L)
        'Pending',        // 12: VISIT STATUS (Col M)
        (data as any).entryBy || '' // 13: ENTRY BY NAME (Col N)
      ];

      console.log('Inserting row into sheet with data:', rowData);

      const insertParams = new URLSearchParams();
      insertParams.append('action', 'insert');
      insertParams.append('sheetName', VISITOR_SHEET);
      insertParams.append('rowData', JSON.stringify(rowData));

      const response = await fetch(GAS_API_URL, {
        method: 'POST',
        body: insertParams
      });
      
      const result = await response.json();
      console.log('Insert result:', result);
      if (!result.success) throw new Error(result.error);
      return result;
    } catch (error) {
      console.error('Error in saveVisitor:', error);
      throw error;
    }
  },

  async markExit(id: string, finalRemark: string, visitStatus: string): Promise<any> {
    try {
      const rowIndex = parseInt(id);
      if (isNaN(rowIndex)) {
        throw new Error(`Invalid row index: ${id}. Please ensure you are passing the correct row number.`);
      }
      const exitTime = new Date().toLocaleString();
      
      // Use the 'update' action from the backend which merges data
      // ID(0), Time(1), Name(2), Contact(3), Co(4), Purp(5), Person(6), Rem1(7), Status(8), Exit(9), Rem2(10), Photo(11), VisitStat(12)
      const rowData = [];
      rowData[8] = 'OUT';
      rowData[9] = exitTime;
      rowData[10] = finalRemark;
      rowData[12] = visitStatus;

      const updateParams = new URLSearchParams();
      updateParams.append('action', 'update');
      updateParams.append('sheetName', VISITOR_SHEET);
      updateParams.append('rowIndex', rowIndex.toString());
      updateParams.append('rowData', JSON.stringify(rowData));

      const response = await fetch(GAS_API_URL, {
        method: 'POST',
        body: updateParams
      });
      
      const result = await response.json();
      if (!result.success) throw new Error(result.error);
      return result;
    } catch (error) {
      console.error('Error marking exit:', error);
      throw error;
    }
  },

  async updateVisitor(rowIndex: number, data: Partial<VisitorFormData>): Promise<any> {
    try {
      // rowData index mapping:
      // Name(2), Contact(3), Co(4), Purp(5), Person(6), Rem1(7)
      const rowData: any[] = [];
      if (data.visitorName) rowData[2] = data.visitorName;
      if (data.contactNo) rowData[3] = data.contactNo;
      if (data.company) rowData[4] = data.company;
      if (data.purpose) rowData[5] = data.purpose;
      if (data.meetingPerson) rowData[6] = data.meetingPerson;
      if (data.remark) rowData[7] = data.remark;

      const updateParams = new URLSearchParams();
      updateParams.append('action', 'update');
      updateParams.append('sheetName', VISITOR_SHEET);
      updateParams.append('rowIndex', rowIndex.toString());
      updateParams.append('rowData', JSON.stringify(rowData));

      const response = await fetch(GAS_API_URL, {
        method: 'POST',
        body: updateParams
      });
      
      const result = await response.json();
      if (!result.success) throw new Error(result.error);
      return result;
    } catch (error) {
      console.error('Error updating visitor:', error);
      throw error;
    }
  },

  async deleteVisitor(rowIndex: number): Promise<any> {
    try {
      const deleteParams = new URLSearchParams();
      deleteParams.append('action', 'delete');
      deleteParams.append('sheetName', VISITOR_SHEET);
      deleteParams.append('rowIndex', rowIndex.toString());

      const response = await fetch(GAS_API_URL, {
        method: 'POST',
        body: deleteParams
      });
      
      const result = await response.json();
      if (!result.success) throw new Error(result.error);
      return result;
    } catch (error) {
      console.error('Error deleting visitor:', error);
      throw error;
    }
  },

  async login(userId: string, password: string): Promise<User | null> {
    try {
      const response = await fetch(`${GAS_API_URL}?sheet=${LOGIN_SHEET}`);
      const result = await response.json();
      
      if (!result.success) throw new Error(result.error);
      
      const [headers, ...rows] = result.data;
      // Columns: User Name (0), User ID (1), User Password (2), Role (3)
      const userRow = rows.find((row: any[]) => row[1]?.toString() === userId && row[2]?.toString() === password);
      
      if (userRow) {
        return {
          username: userRow[0],
          userId: userRow[1],
          role: userRow[3]
        };
      }
      return null;
    } catch (error) {
      console.error('Error during login:', error);
      throw error;
    }
  }
};
