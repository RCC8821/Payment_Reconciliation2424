

// import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

// const baseUrl = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';

// export const mainSummaryApi = createApi({
//   reducerPath: 'mainSummaryApi',

//   baseQuery: fetchBaseQuery({
//     baseUrl,
//     prepareHeaders: (headers) => {
//       headers.set('Content-Type', 'application/json');
//       return headers;
//     },
//   }),

//   // ── Tag Types ──────────────────────────────────────────────────────────────
//   tagTypes: ['BankSummary', 'BankBalance', 'Outstanding', 'LazerData'],

//   endpoints: (builder) => ({

//     // ──────────────────────────────────────────────────────────────────────────
//     // 1. GET /apiSummary/Summary-main  →  All Bank Summary
//     // ──────────────────────────────────────────────────────────────────────────
//     getMainBankSummary: builder.query({
//       query: () => '/apiSummary/Summary-main',
//       providesTags: ['BankSummary'],

//       transformResponse: (response) => {
//         if (response?.success) {
//           return {
//             inTotal          : response.inTotal           || null,
//             outTotal         : response.outTotal          || null,
//             netBalance       : response.netBalance        || null,
//             transactions     : response.transactions      || [],
//             totalTransactions: response.totalTransactions || 0,
//             debug            : response.debug             || null,
//             message          : response.message           || '',
//           };
//         }

//         return {
//           inTotal          : null,
//           outTotal         : null,
//           netBalance       : null,
//           transactions     : [],
//           totalTransactions: 0,
//           message          : response?.error || 'Failed to load bank summary',
//         };
//       },
//     }),

//     // ──────────────────────────────────────────────────────────────────────────
//     // 2. GET /apiSummary/Bank-Balance  →  Bank Balances
//     // ──────────────────────────────────────────────────────────────────────────
//     getBankBalances: builder.query({
//       query: () => '/apiSummary/Bank-Balance',
//       providesTags: ['BankBalance'],

//       transformResponse: (response) => {
//         if (response?.success) {
//           return {
//             balances  : response.data || [],
//             totalBanks: (response.data || []).length,
//             message   : response.message || '',
//           };
//         }

//         return {
//           balances  : [],
//           totalBanks: 0,
//           message   : response?.error || 'Failed to load bank balances',
//         };
//       },
//     }),

//     // ──────────────────────────────────────────────────────────────────────────
//     // 3. GET /apiSummary/outStanding  →  Outstanding Bills
//     // ──────────────────────────────────────────────────────────────────────────
//     getOutstanding: builder.query({
//       query: () => '/apiSummary/outStanding',
//       providesTags: ['Outstanding'],

//       transformResponse: (response) => {
//         if (response?.success) {
//           return {
//             totalOutstanding : response.totalOutstanding  || '0.00',
//             totalNetAmount   : response.totalNetAmount    || '0.00',
//             totalPaidAmount  : response.totalPaidAmount   || '0.00',
//             totalTransactions: response.totalTransactions || 0,
//             transactions     : response.transactions      || [],
//             message          : response.message           || '',
//             debug            : response.debug             || null,
//           };
//         }

//         return {
//           totalOutstanding : '0.00',
//           totalNetAmount   : '0.00',
//           totalPaidAmount  : '0.00',
//           totalTransactions: 0,
//           transactions     : [],
//           message          : response?.error || 'Failed to load outstanding data',
//         };
//       },
//     }),

//     // ──────────────────────────────────────────────────────────────────────────
//     // 4. GET /apiSummary/laser-data  →  Lazer Data ✅ NEW
//     // ──────────────────────────────────────────────────────────────────────────
//     getLazerData: builder.query({
//       query: () => '/apiSummary/laser-data',
//       providesTags: ['LazerData'],

//       transformResponse: (response) => {
//         if (response?.success) {
//           return {
//             totalNetAmount   : response.totalNetAmount    || '0.00',
//             totalPaidAmount  : response.totalPaidAmount   || '0.00',
//             totalBalance     : response.totalBalance      || '0.00',
//             totalTransactions: response.totalTransactions || 0,
//             transactions     : response.transactions      || [],
//             message          : response.message           || '',
//             debug            : response.debug             || null,
//           };
//         }

//         return {
//           totalNetAmount   : '0.00',
//           totalPaidAmount  : '0.00',
//           totalBalance     : '0.00',
//           totalTransactions: 0,
//           transactions     : [],
//           message          : response?.error || 'Failed to load Lazer data',
//         };
//       },
//     }),

//   }),
// });

// // ── Auto-generated hooks ───────────────────────────────────────────────────────
// export const {
//   // Bank Summary
//   useGetMainBankSummaryQuery,
//   useLazyGetMainBankSummaryQuery,

//   // Bank Balance
//   useGetBankBalancesQuery,
//   useLazyGetBankBalancesQuery,

//   // Outstanding
//   useGetOutstandingQuery,
//   useLazyGetOutstandingQuery,

//   // Lazer Data ✅ NEW
//   useGetLazerDataQuery,
//   useLazyGetLazerDataQuery,

// } = mainSummaryApi;

// export default mainSummaryApi;






// mainSummarySlice.js
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

const baseUrl = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';

export const mainSummaryApi = createApi({
  reducerPath: 'mainSummaryApi',

  baseQuery: fetchBaseQuery({
    baseUrl,
    prepareHeaders: (headers) => {
      headers.set('Content-Type', 'application/json');
      return headers;
    },
  }),

  // ── Tag Types ──────────────────────────────────────────────────────────────
  tagTypes: ['BankSummary', 'BankBalance', 'Outstanding', 'LazerData'],

  endpoints: (builder) => ({

    // ──────────────────────────────────────────────────────────────────────────
    // 1. GET /apiSummary/Summary-main
    // ──────────────────────────────────────────────────────────────────────────
    getMainBankSummary: builder.query({
      query: () => '/apiSummary/Summary-main',
      providesTags: ['BankSummary'],
      transformResponse: (response) => {
        if (response?.success) {
          return {
            inTotal          : response.inTotal           || null,
            outTotal         : response.outTotal          || null,
            netBalance       : response.netBalance        || null,
            transactions     : response.transactions      || [],
            totalTransactions: response.totalTransactions || 0,
            debug            : response.debug             || null,
            message          : response.message           || '',
          };
        }
        return {
          inTotal          : null,
          outTotal         : null,
          netBalance       : null,
          transactions     : [],
          totalTransactions: 0,
          message          : response?.error || 'Failed to load bank summary',
        };
      },
    }),

    // ──────────────────────────────────────────────────────────────────────────
    // 2. GET /apiSummary/Bank-Balance
    // ──────────────────────────────────────────────────────────────────────────
    getBankBalances: builder.query({
      query: () => '/apiSummary/Bank-Balance',
      providesTags: ['BankBalance'],
      transformResponse: (response) => {
        if (response?.success) {
          return {
            balances  : response.data || [],
            totalBanks: (response.data || []).length,
            message   : response.message || '',
          };
        }
        return {
          balances  : [],
          totalBanks: 0,
          message   : response?.error || 'Failed to load bank balances',
        };
      },
    }),

    // ──────────────────────────────────────────────────────────────────────────
    // 3. GET /apiSummary/outStanding
    // ──────────────────────────────────────────────────────────────────────────
    getOutstanding: builder.query({
      query: () => '/apiSummary/outStanding',
      providesTags: ['Outstanding'],
      transformResponse: (response) => {
        if (response?.success) {
          return {
            totalOutstanding : response.totalOutstanding  || '0.00',
            totalNetAmount   : response.totalNetAmount    || '0.00',
            totalPaidAmount  : response.totalPaidAmount   || '0.00',
            totalTransactions: response.totalTransactions || 0,
            transactions     : response.transactions      || [],
            message          : response.message           || '',
            debug            : response.debug             || null,
          };
        }
        return {
          totalOutstanding : '0.00',
          totalNetAmount   : '0.00',
          totalPaidAmount  : '0.00',
          totalTransactions: 0,
          transactions     : [],
          message          : response?.error || 'Failed to load outstanding data',
        };
      },
    }),

    // ──────────────────────────────────────────────────────────────────────────
    // 4. GET /apiSummary/laser-data  ✅ UPDATED
    // ──────────────────────────────────────────────────────────────────────────
    getLazerData: builder.query({
      query: () => '/apiSummary/laser-data',
      providesTags: ['LazerData'],
      transformResponse: (response) => {
        if (response?.success) {
          return {
            // ── Aggregate totals ──────────────────────────
            totalNetAmount    : response.totalNetAmount     || '0.00', // I col
            totalSDAmount     : response.totalSDAmount      || '0.00', // L col
            totalTDSAmount    : response.totalTDSAmount     || '0.00', // N col
            totalActualPayable: response.totalActualPayable || '0.00', // M col
            totalPaidAmount   : response.totalPaidAmount    || '0.00', // P col
            totalBalance      : response.totalBalance       || '0.00', // I - P
            // ── Meta ─────────────────────────────────────
            totalTransactions : response.totalTransactions  || 0,
            transactions      : response.transactions       || [],
            message           : response.message            || '',
            debug             : response.debug              || null,
          };
        }
        return {
          totalNetAmount    : '0.00',
          totalSDAmount     : '0.00',
          totalTDSAmount    : '0.00',
          totalActualPayable: '0.00',
          totalPaidAmount   : '0.00',
          totalBalance      : '0.00',
          totalTransactions : 0,
          transactions      : [],
          message           : response?.error || 'Failed to load Lazer data',
        };
      },
    }),

  }),
});

// ── Auto-generated hooks ───────────────────────────────────────────────────────
export const {
  useGetMainBankSummaryQuery,
  useLazyGetMainBankSummaryQuery,
  useGetBankBalancesQuery,
  useLazyGetBankBalancesQuery,
  useGetOutstandingQuery,
  useLazyGetOutstandingQuery,
  useGetLazerDataQuery,      // ✅
  useLazyGetLazerDataQuery,  // ✅
} = mainSummaryApi;

export default mainSummaryApi;