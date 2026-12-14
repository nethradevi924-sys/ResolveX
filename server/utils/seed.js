import User from '../models/User.js';
import Ticket from '../models/Ticket.js';

const hoursAgo = (hrs) => new Date(Date.now() - hrs * 60 * 60 * 1000);

export const seedIfEmpty = async () => {
  const existingUsers = await User.countDocuments();
  if (existingUsers > 0) return false;

  const [admin, techAlex, techPriya, techMarcus, empJordan, empElena, empSam] =
    await User.create([
      {
        name: 'Maya Lin',
        email: 'admin@resolvex.com',
        password: 'password123',
        role: 'admin',
        department: 'IT Operations',
        specialty: 'Service Desk Lead',
      },
      {
        name: 'Alex Rivera',
        email: 'tech@resolvex.com',
        password: 'password123',
        role: 'technician',
        department: 'IT Support',
        specialty: 'Network & Wi-Fi',
      },
      {
        name: 'Priya Nair',
        email: 'priya.tech@resolvex.com',
        password: 'password123',
        role: 'technician',
        department: 'IT Support',
        specialty: 'Hardware & Laptops',
      },
      {
        name: 'Marcus Vance',
        email: 'marcus.tech@resolvex.com',
        password: 'password123',
        role: 'technician',
        department: 'IT Security',
        specialty: 'Enterprise Apps & IAM',
      },
      {
        name: 'Jordan Patel',
        email: 'employee@resolvex.com',
        password: 'password123',
        role: 'employee',
        department: 'Product Design',
      },
      {
        name: 'Elena Rostova',
        email: 'elena@resolvex.com',
        password: 'password123',
        role: 'employee',
        department: 'Finance',
      },
      {
        name: 'Sam Chen',
        email: 'sam@resolvex.com',
        password: 'password123',
        role: 'employee',
        department: 'Engineering',
      },
    ]);

  const sampleTickets = [
    {
      title: 'Corp-WiFi drops every 15 minutes on 4th floor',
      description:
        'Laptop disconnects from Corp-WiFi near Conference Room B and fails to renew DHCP lease until Wi-Fi is toggled off and on.',
      category: 'Network',
      priority: 'Critical',
      status: 'In Progress',
      createdBy: empJordan._id,
      assignedTo: techAlex._id,
      acceptedAt: hoursAgo(4),
      createdAt: hoursAgo(6),
      updatedAt: hoursAgo(2),
      comments: [
        {
          author: techAlex._id,
          authorName: techAlex.name,
          authorRole: techAlex.role,
          message: 'Checking AP-4B controller logs now. Looks like channel interference on 5GHz.',
          createdAt: hoursAgo(3),
        },
        {
          author: empJordan._id,
          authorName: empJordan.name,
          authorRole: empJordan.role,
          message: 'Thanks Alex, let me know if you need my MAC address.',
          createdAt: hoursAgo(2),
        },
      ],
      activityLog: [
        {
          action: 'Ticket Created',
          actorName: empJordan.name,
          actorRole: empJordan.role,
          details: 'Reported with Critical priority in Network',
          createdAt: hoursAgo(6),
        },
        {
          action: 'Technician Assigned',
          actorName: admin.name,
          actorRole: admin.role,
          details: `Assigned to ${techAlex.name}`,
          createdAt: hoursAgo(5),
        },
        {
          action: 'Ticket Accepted',
          actorName: techAlex.name,
          actorRole: techAlex.role,
          details: 'Technician accepted the support request and started working',
          createdAt: hoursAgo(4),
        },
      ],
    },
    {
      title: 'Cannot access NetSuite ERP after SSO password rotation',
      description:
        'After changing my Okta password this morning, NetSuite displays SAML Assertion Invalid (Error 403). Need urgent access for month-end closing.',
      category: 'Access & Accounts',
      priority: 'High',
      status: 'Open',
      createdBy: empElena._id,
      assignedTo: techMarcus._id,
      createdAt: hoursAgo(3),
      updatedAt: hoursAgo(2),
      activityLog: [
        {
          action: 'Ticket Created',
          actorName: empElena.name,
          actorRole: empElena.role,
          details: 'Reported with High priority in Access & Accounts',
          createdAt: hoursAgo(3),
        },
        {
          action: 'Technician Assigned',
          actorName: admin.name,
          actorRole: admin.role,
          details: `Assigned to ${techMarcus.name}`,
          createdAt: hoursAgo(2),
        },
      ],
    },
    {
      title: 'MacBook Pro battery swelling and trackpad not clicking',
      description:
        'My 2023 MacBook Pro trackpad stopped physically clicking and the bottom case looks slightly raised near the palm rest.',
      category: 'Hardware',
      priority: 'Critical',
      status: 'Open',
      createdBy: empJordan._id,
      assignedTo: null,
      createdAt: hoursAgo(1.5),
      updatedAt: hoursAgo(1.5),
      activityLog: [
        {
          action: 'Ticket Created',
          actorName: empJordan.name,
          actorRole: empJordan.role,
          details: 'Reported with Critical priority in Hardware',
          createdAt: hoursAgo(1.5),
        },
      ],
    },
    {
      title: 'Figma desktop app crashes when exporting large prototypes',
      description:
        'Every time I export a multi-page PDF from Figma desktop v124, the application freezes and restarts without saving.',
      category: 'Software',
      priority: 'Medium',
      status: 'Resolved',
      createdBy: empJordan._id,
      assignedTo: techPriya._id,
      acceptedAt: hoursAgo(30),
      resolvedAt: hoursAgo(26),
      resolutionNotes:
        'Cleared corrupted Figma GPU cache, disabled hardware acceleration conflict, and updated desktop client to v125.2. Verified PDF export works.',
      createdAt: hoursAgo(32),
      updatedAt: hoursAgo(26),
      comments: [
        {
          author: techPriya._id,
          authorName: techPriya.name,
          authorRole: techPriya.role,
          message: 'Updated client and cleared cache. Please verify export on your large file.',
          createdAt: hoursAgo(26),
        },
      ],
      activityLog: [
        {
          action: 'Ticket Created',
          actorName: empJordan.name,
          actorRole: empJordan.role,
          details: 'Reported with Medium priority in Software',
          createdAt: hoursAgo(32),
        },
        {
          action: 'Status Updated',
          actorName: techPriya.name,
          actorRole: techPriya.role,
          details: 'In Progress → Resolved',
          createdAt: hoursAgo(26),
        },
      ],
    },
    {
      title: 'Request VPN client certificate renewal for remote travel',
      description:
        'My WireGuard VPN profile expires next week and I am traveling for client workshops.',
      category: 'Security',
      priority: 'Low',
      status: 'Closed',
      createdBy: empSam._id,
      assignedTo: techMarcus._id,
      acceptedAt: hoursAgo(70),
      resolvedAt: hoursAgo(68),
      closedAt: hoursAgo(60),
      resolutionNotes:
        'Issued new 12-month WireGuard certificate and revoked expiring key pair. Confirmed handshake test.',
      createdAt: hoursAgo(72),
      updatedAt: hoursAgo(60),
      activityLog: [
        {
          action: 'Ticket Created',
          actorName: empSam.name,
          actorRole: empSam.role,
          details: 'Reported with Low priority in Security',
          createdAt: hoursAgo(72),
        },
        {
          action: 'Status Updated',
          actorName: techMarcus.name,
          actorRole: techMarcus.role,
          details: 'Resolved → Closed',
          createdAt: hoursAgo(60),
        },
      ],
    },
    {
      title: 'Docker Desktop WSL2 engine fails with virtualization error',
      description:
        'After Windows cumulative update KB5034, Docker Desktop fails to start with "HCS_E_HYPERV_NOT_INSTALLED".',
      category: 'Software',
      priority: 'High',
      status: 'Resolved',
      createdBy: empSam._id,
      assignedTo: techPriya._id,
      acceptedAt: hoursAgo(50),
      resolvedAt: hoursAgo(45),
      resolutionNotes:
        'Re-enabled Windows Virtual Machine Platform feature via DISM and updated WSL2 kernel package.',
      createdAt: hoursAgo(52),
      updatedAt: hoursAgo(45),
      activityLog: [
        {
          action: 'Ticket Created',
          actorName: empSam.name,
          actorRole: empSam.role,
          details: 'Reported with High priority in Software',
          createdAt: hoursAgo(52),
        },
        {
          action: 'Status Updated',
          actorName: techPriya.name,
          actorRole: techPriya.role,
          details: 'In Progress → Resolved',
          createdAt: hoursAgo(45),
        },
      ],
    },
    {
      title: 'USB-C docking station dual monitors flickering',
      description:
        'External Dell 27-inch monitors connected via Lenovo ThinkPad dock flicker intermittently during video calls.',
      category: 'Hardware',
      priority: 'Medium',
      status: 'In Progress',
      createdBy: empElena._id,
      assignedTo: techPriya._id,
      acceptedAt: hoursAgo(18),
      createdAt: hoursAgo(22),
      updatedAt: hoursAgo(18),
      activityLog: [
        {
          action: 'Ticket Created',
          actorName: empElena.name,
          actorRole: empElena.role,
          details: 'Reported with Medium priority in Hardware',
          createdAt: hoursAgo(22),
        },
        {
          action: 'Ticket Accepted',
          actorName: techPriya.name,
          actorRole: techPriya.role,
          details: 'Ordered replacement Thunderbolt 4 cable and updating dock firmware',
          createdAt: hoursAgo(18),
        },
      ],
    },
    {
      title: 'Suspicious phishing email impersonating HR benefits portal',
      description:
        'Received an email from hr-benefits-update@external-mail.co asking employees to re-enter MFA codes.',
      category: 'Security',
      priority: 'Critical',
      status: 'Resolved',
      createdBy: empElena._id,
      assignedTo: techMarcus._id,
      acceptedAt: hoursAgo(95),
      resolvedAt: hoursAgo(93.5),
      resolutionNotes:
        'Blocked sender domain across Exchange gateway, purged 14 matching messages from org mailboxes, and confirmed zero credential submissions.',
      createdAt: hoursAgo(96),
      updatedAt: hoursAgo(93.5),
      activityLog: [
        {
          action: 'Ticket Created',
          actorName: empElena.name,
          actorRole: empElena.role,
          details: 'Reported with Critical priority in Security',
          createdAt: hoursAgo(96),
        },
        {
          action: 'Status Updated',
          actorName: techMarcus.name,
          actorRole: techMarcus.role,
          details: 'In Progress → Resolved',
          createdAt: hoursAgo(93.5),
        },
      ],
    },
    {
      title: 'Need Adobe Creative Cloud license provisioned for new contractor',
      description:
        'Please assign an Adobe CC All Apps seat to our onboarding design contractor starting Monday.',
      category: 'Access & Accounts',
      priority: 'Low',
      status: 'Open',
      createdBy: empJordan._id,
      assignedTo: null,
      createdAt: hoursAgo(10),
      updatedAt: hoursAgo(10),
      activityLog: [
        {
          action: 'Ticket Created',
          actorName: empJordan.name,
          actorRole: empJordan.role,
          details: 'Reported with Low priority in Access & Accounts',
          createdAt: hoursAgo(10),
        },
      ],
    },
    {
      title: 'Office printer on 2nd floor jammed and offline on print server',
      description:
        'HP LaserJet M608 near Finance Pod shows "Tray 2 Jam" even after clearing paper and appears offline in Windows Printers.',
      category: 'Hardware',
      priority: 'Medium',
      status: 'Closed',
      createdBy: empElena._id,
      assignedTo: techAlex._id,
      acceptedAt: hoursAgo(118),
      resolvedAt: hoursAgo(114),
      closedAt: hoursAgo(110),
      resolutionNotes:
        'Replaced worn pickup roller in Tray 2 and restarted spooler service on print-srv-02.',
      createdAt: hoursAgo(120),
      updatedAt: hoursAgo(110),
      activityLog: [
        {
          action: 'Ticket Created',
          actorName: empElena.name,
          actorRole: empElena.role,
          details: 'Reported with Medium priority in Hardware',
          createdAt: hoursAgo(120),
        },
        {
          action: 'Status Updated',
          actorName: techAlex.name,
          actorRole: techAlex.role,
          details: 'Resolved → Closed',
          createdAt: hoursAgo(110),
        },
      ],
    },
  ];

  for (const item of sampleTickets) {
    await Ticket.create(item);
  }

  return true;
};
