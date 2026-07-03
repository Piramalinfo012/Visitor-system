export interface Visitor {
  id: string; 
  timestamp: string; // Entry Time
  visitorName: string;
  contactNo: string;
  company: string;
  purpose: string;
  meetingPerson: string;
  remark?: string;
  status: 'IN' | 'OUT';
  visitStatus?: 'Completed' | 'Pending' | 'Revisit';
  exitTime?: string;
  finalRemark?: string;
  entryBy?: string;
  photo: string; 
  rowIndex?: number;
}

export interface User {
  username: string;
  userId: string;
  role: string;
}

export interface VisitorFormData {
  visitorName: string;
  contactNo: string;
  company: string;
  purpose: string;
  meetingPerson: string;
  remark: string;
  photo: string;
}
