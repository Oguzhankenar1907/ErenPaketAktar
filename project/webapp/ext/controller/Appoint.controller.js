sap.ui.define([
    "sap/ui/core/Fragment",
    "sap/m/MessageToast",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/ui/Device",
    "sap/ui/core/format/DateFormat",
    "sap/m/MessageBox",
    "sap/ui/comp/valuehelpdialog/ValueHelpDialog",
    "sap/ui/model/json/JSONModel",
    "sap/ui/core/BusyIndicator"
], function (Fragment, MessageToast, Filter, FilterOperator, Device, DateFormat, MessageBox, ValueHelpDialog, JSONModel, BusyIndicator) {
    'use strict';
    return {

        onInit: function (oEvent) {
            var oDataModel = this.getOwnerComponent().getModel("oDataModel");
            this.oMainModel = this.getOwnerComponent().getModel("mainModel");
            this.getView().setModel(this.oMainModel, "mainModel");
            this._initModel();
            var oTable = this.getView().byId(
                "com.erenho.project::sap.suite.ui.generic.template.ListReport.view.ListReport::PYMBATCH_Bank--responsiveTable"
            );
            if (oTable) {
                oTable.setMultiSelectMode("Default");
            }

        },
        onBeforeRebindTableExtension: function (oEvent) {

            var oButtonTab0 = this.byId("onTopluEtkinlestirButton-tab2");
            if (oButtonTab0) {
                oButtonTab0.setVisible(false);
            }

            var oAppointBtn = this.byId("onAppointButton-tab0");
            if (oAppointBtn) {
                oAppointBtn.setVisible(false);
            }

            var oDeleteBtn = this.byId("onDeleteButton-tab2");
            if (oDeleteBtn) {
                oDeleteBtn.setVisible(false);
            }

            var oSmartTable = oEvent.getSource();
            var sEntitySet = oSmartTable.getEntitySet();


            if (sEntitySet === "Item") {
                var oInnerTable = oSmartTable.getTable();
                if (oInnerTable) {
                    oInnerTable.setMultiSelectMode("Default");
                    oInnerTable.setGrowingThreshold(1000);
                }
                var oBindingParams = oEvent.getParameter("bindingParams");
                oBindingParams.filters = oBindingParams.filters || [];
                var oView = this.getView();

                // 1. Ödeyen Firma Adı
                var oPayerCompanyNameInput = oView.byId("payerCompanyNameInput");
                if (oPayerCompanyNameInput && oPayerCompanyNameInput.getValue()) {
                    oBindingParams.filters.push(new sap.ui.model.Filter("Payercompanyname", sap.ui.model.FilterOperator.Contains, oPayerCompanyNameInput.getValue()));
                }

                // 2. Ödeme Talebi
                var oPaymentOrderInput = oView.byId("paymentOrderInput");
                if (oPaymentOrderInput && oPaymentOrderInput.getValue()) {
                    oBindingParams.filters.push(new sap.ui.model.Filter("Paymentorder", sap.ui.model.FilterOperator.EQ, oPaymentOrderInput.getValue()));
                }

                // 3. Ödeme Talebi Kalemi
                var oPaymentLineInput = oView.byId("paymentLineInput");
                if (oPaymentLineInput && oPaymentLineInput.getValue()) {
                    oBindingParams.filters.push(new sap.ui.model.Filter("Paymentline", sap.ui.model.FilterOperator.EQ, oPaymentLineInput.getValue()));
                }

                // 4. Ödeyen Firma
                var oPayerCompanyInput = oView.byId("payerCompanyInput");
                if (oPayerCompanyInput && oPayerCompanyInput.getValue()) {
                    oBindingParams.filters.push(new sap.ui.model.Filter("Payercompany", sap.ui.model.FilterOperator.Contains, oPayerCompanyInput.getValue()));
                }
                // 5. Ödeme Tarihi (Formatlanmış Filtreleme)
                var oPaymentDatePicker = oView.byId("paymentDatePicker");
                if (oPaymentDatePicker && oPaymentDatePicker.getDateValue()) {
                    var oDate = oPaymentDatePicker.getDateValue();

                    // Tarihi GG.AA.YYYY formatında string'e çeviriyoruz
                    var oDateFormat = sap.ui.core.format.DateFormat.getDateTimeInstance({
                        pattern: "dd.MM.yyyy"
                    });
                    var sFormattedDate = oDateFormat.format(oDate); // Sonuç: "28.01.2026" gibi döner

                    console.log("DEBUG: Filtreye gönderilen tarih formatı: " + sFormattedDate);

                    // Filtreyi Date nesnesi değil, doğrudan String olarak gönderiyoruz
                    oBindingParams.filters.push(new sap.ui.model.Filter("Paymentdate", sap.ui.model.FilterOperator.EQ, sFormattedDate));
                }

                // 6. Para Birimi (Elle yazılan değer)
                var oCurrencyInput = oView.byId("currencyInput");
                if (oCurrencyInput && oCurrencyInput.getValue()) {
                    oBindingParams.filters.push(new sap.ui.model.Filter("Currency", sap.ui.model.FilterOperator.EQ, oCurrencyInput.getValue().toUpperCase()));
                }

                var oPaymentGroupInput = oView.byId("paymentGroupInput");
                if (oPaymentGroupInput && oPaymentGroupInput.getValue()) {
                    oBindingParams.filters.push(new sap.ui.model.Filter("PaymentGroup", sap.ui.model.FilterOperator.EQ, oPaymentGroupInput.getValue()));
                }

                console.log("DEBUG: Manuel filtreler Item tablosuna eklendi.");
            }
        },
        _initModel: function () {
            this.oMainModel.setProperty("/I_HouseBankAccountStdVH", []);
            this.oMainModel.setProperty("/I_PaymentType", []);
        },

        onAppointButton: function (oEvent) {
            var sSelectedKey = oEvent.mParameters.id;
            var that = this;

            // Sekme kontrolü: tab0'da bu işlem uyarısı verilir ve işlem kesilir
            if (sSelectedKey === "com.erenho.project::sap.suite.ui.generic.template.ListReport.view.ListReport::PYMBATCH_Bank--onAppointButton-tab0") {
                sap.m.MessageBox.error("Ödeme talimatı için bu işlev kullanılabilir!");
                return;
            }

            // Fiori Launchpad üzerinden aktif kullanıcıyı alıyoruz
            var sUsername = "";
            if (sap.ushell && sap.ushell.Container) {
                sUsername = sap.ushell.Container.getUser().getFullName();
            }

            var oModel = this.getView().getModel();

            var sAuthPath = oModel.createKey("/Button", {
                Username: sUsername
            });

            // Yetki Tablosundan Kullanıcıyı Oku
            oModel.read(sAuthPath, {
                success: function (oData) {

                    // Boolean (true/false) yetki kontrolü
                    if (oData.OPYTayinEt === true) {

                        // Kullanıcı yetkiliyse dialog ekranını aç
                        that._openAppointDialog();

                    } else {
                        sap.m.MessageBox.error("Bu işlemi gerçekleştirmek için 'Tayin Et' yetkiniz bulunmamaktadır.");
                    }
                },
                error: function (oError) {
                    sap.m.MessageBox.error("Kullanıcı yetki tablosunda bulunamadı. Bu işlemi gerçekleştirmek için yetkiniz bulunmamaktadır.");
                }
            });
        },

        // Yetkili kullanıcı için açılan dialog fonksiyonu
        _openAppointDialog: function () {
            var that = this;
            this._resetDialogData(); // Dialog verilerini sıfırla

            let aData = [];
            let aContexts = this.extensionAPI.getSelectedContexts();
            aContexts.forEach(element => {
                let data = element.getModel().getObject(element.getPath());
                aData.push(data);
            });

            this.oMainModel.setProperty("/SelectedItems", aData);

            // Mevcut dialog'u temizle
            if (this.pDialog) {
                this.pDialog.destroy();
                this.pDialog = null;
            }

            var oView = this.getView();

            Fragment.load({
                name: "com.erenho.project.ext.fragment.appoint",
                type: "XML",
                controller: this
            }).then((oDialog) => {
                this.pDialog = oDialog;
                oView.addDependent(this.pDialog);
                this.pDialog.open();
            });
        },

        // Function to open the value help dialog
        onBankAccountValueHelp: function (oEvent) {
            var oInput = oEvent.getSource();
            var oView = this.getView();
            var oModel = this.getView().getModel();
            var that = this;

            // Create and open the ValueHelpDialog
            if (!this._oValueHelpDialog) {
                Fragment.load({
                    name: "com/erenho/project/ext/fragment/ValueHelpDialog",
                    controller: this
                }).then(function (oDialog) {
                    this._oValueHelpDialog = oDialog;
                    this.pDialog.setModel(that.oMainModel, "mainModel");
                    oView.addDependent(this._oValueHelpDialog);
                    this._oValueHelpDialog.open();
                }.bind(this));
            } else {
                this._oValueHelpDialog.open();
            }
            oModel.read("/I_HouseBankAccountStdVH", {
                urlParameters: {
                    "$top": 10000
                },
                success: function (oData) {
                    var sData = oData.results;
                    that.oMainModel.setProperty("/I_HouseBankAccountStdVH", sData);
                    BusyIndicator.hide();
                }.bind(that),
                error: function (oError) {
                    BusyIndicator.hide();
                    MessageBox.error("Hata: " + oError.message);
                }
            });
        },

        onPaymentValueHelp: function (oEvent) {
            var oInput = oEvent.getSource();
            var oView = this.getView();
            var oModel = this.getView().getModel();
            var that = this;

            // Create and open the ValueHelpDialog
            if (!this._oValueHelpDialogPayment) {
                Fragment.load({
                    name: "com/erenho/project/ext/fragment/ValueHelpDialogPayment",
                    controller: this
                }).then(function (oDialog) {
                    this._oValueHelpDialogPayment = oDialog;
                    this.pDialog.setModel(that.oMainModel, "mainModel");
                    oView.addDependent(this._oValueHelpDialogPayment);
                    this._oValueHelpDialogPayment.open();
                }.bind(this));
            } else {
                this._oValueHelpDialogPayment.open();
            }
            oModel.read("/I_PaymentType", {
                success: function (oData) {
                    var sData = oData.results;
                    that.oMainModel.setProperty("/I_PaymentType", sData);
                }.bind(that),
                error: function (oError) {
                    MessageBox.error("Hata: " + oError.message);
                }
            });
        },

        onSelectPaymentDate: function (oEvent) {
            var oDatePicker = oEvent.getSource();
            var oSelectedDate = oDatePicker.getDateValue();
            if (oSelectedDate) {
                var oDateFormat = DateFormat.getInstance({ pattern: "dd/MM/yyyy" });
                var sFormattedDate = oDateFormat.format(oSelectedDate);
                this.oMainModel.setProperty("/selectedPaymentDate", sFormattedDate);
            } else {
                MessageToast.show("Tarih seçilmedi!");
            }

            if (this.pDialog) {
                var oDatePickerFragment = sap.ui.getCore().byId(this.pDialog.getId() + "--paymentDate");
                if (oDatePickerFragment) {
                    oDatePickerFragment.setDateValue(null);
                }
            }
        },

        onBankAccountRowPress: function (oEvent) {
            var oItem = oEvent.getSource();
            var oRadioButton = oItem.getCells()[0];

            oRadioButton.setSelected(true);

            var selectedRowData = oItem.getBindingContext("mainModel").getObject();
            this.getView().getModel("mainModel").setProperty("/selectedBankAccount", selectedRowData);

            oRadioButton.fireSelect({ selected: true });
        },

        onPaymentTypeRowPress: function (oEvent) {
            var oItem = oEvent.getSource();
            var oRadioButton = oItem.getCells()[0];

            oRadioButton.setSelected(true);

            var selectedRowDataPayment = oItem.getBindingContext("mainModel").getObject();
            this.getView().getModel("mainModel").setProperty("/selectedPaymentType", selectedRowDataPayment);

            oRadioButton.fireSelect({ selected: true });
        },

        onSelectBankAccount: function () {
            var selectedBankAccount = this.getView().getModel("mainModel").getProperty("/selectedBankAccount");
            this._oValueHelpDialog.close();
            this._clearValueHelpFilters();
        },

        onselectedPaymentType: function () {
            var selectedPaymentType = this.getView().getModel("mainModel").getProperty("/selectedPaymentType");
            this._oValueHelpDialogPayment.close();
        },

        onSelectRadioButton: function (oEvent) {
            var selectedRowData = oEvent.getSource().getBindingContext("mainModel").getObject();
            this.getView().getModel("mainModel").setProperty("/selectedBankAccount", selectedRowData);
            oEvent.getSource().setSelected(true);
        },

        onSelectRadioButtonPayment: function (oEvent) {
            var selectedRowDataPayment = oEvent.getSource().getBindingContext("mainModel").getObject();
            this.getView().getModel("mainModel").setProperty("/selectedPaymentType", selectedRowDataPayment);
            oEvent.getSource().setSelected(true);
        },

        /**
         * @name onSavePress
         * @description Seçili ödeme taleplerini doğrular, asenkron olarak ödeme grubu yetkilerini kontrol eder ve banka tayin (batch create) işlemini gerçekleştirir.
         * @developer Oğuzhan Kenar
         * @date 2026-04-09
         */
        onSavePress: function () {
            var oMainModel = this.oMainModel;
            var that = this;
            var oModel = this.getView().getModel();

            // Modelden seçili bağlamları alıp diziye aktarma işlemi
            let aData = [];
            let aContexts = this.extensionAPI.getSelectedContexts();

            aContexts.forEach(function (element) {
                let data = element.getModel().getObject(element.getPath());
                aData.push(data);
            });

            this.oMainModel.setProperty("/SelectedItem", aData);
            this.oMainModel.setProperty("/SelectedItems", aData);

            var SelectedItems = this.oMainModel.getProperty("/SelectedItems");
            var selectedBankAccount = this.oMainModel.getProperty("/selectedBankAccount");
            var selectedPaymentType = this.oMainModel.getProperty("/selectedPaymentType");
            var sSelectedDate = this.oMainModel.getProperty("/selectedPaymentDate");

            // 1. TEMEL EKSİKLİK KONTROLLERİ
            if (!SelectedItems || SelectedItems.length === 0) {
                sap.m.MessageBox.warning("Herhangi bir kalem seçilmedi.");
                return;
            }

            if (!selectedBankAccount || !selectedBankAccount.BankAccountInternalID) {
                sap.m.MessageBox.error("Lütfen banka hesap tanıtıcısı seçiniz!");
                return;
            }

            if (!selectedPaymentType || !selectedPaymentType.value_low) {
                sap.m.MessageBox.error("Lütfen ödeme tipi seçiniz!");
                return;
            }

            if (!sSelectedDate) {
                sap.m.MessageBox.error("Lütfen ödeme tarihi seçiniz!");
                return;
            }

            // 2. FİRMA VE ŞİRKET KODU KONTROLLERİ (Payercompany Senkronizasyonu)
            var referencePayerCompany = SelectedItems[0].Payercompany;
            var isAllSame = SelectedItems.every(function (item) {
                return item.Payercompany === referencePayerCompany;
            });

            if (!isAllSame) {
                sap.m.MessageBox.error("Seçilen Ödeme Taleplerinin Ödeyen Firmaları Farklı Olamaz!");
                return;
            }

            if (selectedBankAccount.CompanyCode !== referencePayerCompany) {
                sap.m.MessageBox.error("Banka Hesabının Şirket Kodu ile Ödeme Taleplerinin Şirket Kodları Uyuşmuyor!");
                return;
            }

            // 3. TARİH GEÇERLİLİK KONTROLLERİ
            let hasError = false;
            var today = new Date();
            today.setHours(0, 0, 0, 0);

            var currentYear = today.getFullYear();
            var currentMonth = String(today.getMonth() + 1).padStart(2, '0');
            var currentDay = String(today.getDate()).padStart(2, '0');
            var todayStr = Number(`${currentYear}${currentMonth}${currentDay}`);

            SelectedItems.forEach(function (item) {
                var selectedPaymentDateString = that.oMainModel.getProperty("/selectedPaymentDate");
                var sanitizedSelectedDateString = selectedPaymentDateString.replace(/\//g, '');

                var selectedYear = sanitizedSelectedDateString.substr(4, 4);
                var selectedMonth = sanitizedSelectedDateString.substr(2, 2);
                var selectedDay = sanitizedSelectedDateString.substr(0, 2);

                var selectedDateObj = parseInt((selectedYear + selectedMonth + selectedDay), 10);

                if (selectedDateObj < todayStr) {
                    sap.m.MessageBox.error(
                        "Seçilen ödeme tarihi bugünden önce olamaz. Lütfen bugün veya ileri bir tarih seçiniz.",
                        {
                            icon: sap.m.MessageBox.Icon.ERROR,
                            title: "Geçersiz Tarih",
                            actions: [sap.m.MessageBox.Action.OK]
                        }
                    );
                    hasError = true;
                }
            });

            if (hasError) {
                return;
            }

            // 4. ÖDEME TİPİ VE TUTARLILIK KONTROLLERİ
            let uniquePaymentTypes = [...new Set(SelectedItems.map(function (item) { return item.Paymenttype; }))];
            if (uniquePaymentTypes.length > 1) {
                sap.m.MessageBox.error("Seçilen satırların ödeme tipleri tek bir değer içermelidir");
                return;
            }

            const selectedPaymentValueLow = selectedPaymentType.value_low;
            if (uniquePaymentTypes[0] !== selectedPaymentValueLow) {
                sap.m.MessageBox.error("Seçilen Ödeme tipi ile paket içerisindeki ödeme tipi uyuşmamaktadır");
                return;
            }

            // 5. PARA BİRİMİ EŞLEŞME KONTROLÜ
            let houseBankCurrency = selectedBankAccount.BankAccountCurrency;
            let currencies = SelectedItems.map(function (item) { return item.Currency; });
            let invalidCurrencies = currencies.filter(function (currency) { return currency !== houseBankCurrency; });

            if (invalidCurrencies.length > 0) {
                sap.m.MessageBox.error("Seçilen para birimleri ile Ödeme paketi içerisinde ki para birimi uyuşmamaktadır");
                return;
            }

            // 6. ÖDEME GRUBU (PAYMENT GROUP) YETKİ KONTROLÜ VE KAYIT ZİNCİRİ
            let uniquePaymentGroups = [...new Set(SelectedItems.map(function (item) { return item.PaymentGroup; }))];

            sap.ui.core.BusyIndicator.show(0);

            oModel.read("/BT_PAYMENTGROUP_AUTH", {
                filters: [
                    new sap.ui.model.Filter("Companycode", sap.ui.model.FilterOperator.EQ, referencePayerCompany)
                ],
                success: function (oDataAuth) {
                    var aResults = oDataAuth.results;

                    if (aResults.length === 0) {
                        sap.ui.core.BusyIndicator.hide();
                        sap.m.MessageBox.error("Şirket koduna ait ödeme grubu yetki kaydı bulunamadı.");
                        return;
                    }

                    var sAppointmentstatus = aResults[0].Appointmentstatus;

                    if (sAppointmentstatus === "Tekli" && uniquePaymentGroups.length > 1) {
                        sap.ui.core.BusyIndicator.hide();
                        sap.m.MessageBox.error("Farklı ödeme grupları tayin edilemez!");
                        return;
                    }

                    // --- YETKİ ONAYLANDI: TAYİN (CREATE) İŞLEMİNE GEÇİŞ ---
                    var selectedPaymentDateString = that.oMainModel.getProperty("/selectedPaymentDate");
                    var sanitizedSelectedDateString = selectedPaymentDateString.replace(/\//g, '');
                    var selectedDayStr = sanitizedSelectedDateString.substr(0, 2);
                    var selectedMonthStr = sanitizedSelectedDateString.substr(2, 2);
                    var selectedYearStr = sanitizedSelectedDateString.substr(4, 4);

                    var selectedDateStringFormat = selectedDayStr + "." + selectedMonthStr + "." + selectedYearStr;

                    const oHeader = {
                        Bankaccountinternalid: selectedBankAccount.BankAccountInternalID,
                        BankControlKey: selectedBankAccount.BankControlKey,
                        Companycode: selectedBankAccount.CompanyCode,
                        Housebank: selectedBankAccount.HouseBank,
                        Housebankaccount: selectedBankAccount.HouseBankAccount,
                        Paymentdatepb: sSelectedDate,
                        IBAN: selectedBankAccount.IBAN,
                        BankName: selectedBankAccount.BankName,
                        Paymenttype: selectedPaymentValueLow,
                        sSelectedDate: selectedDateStringFormat,
                        BankInternalID: selectedBankAccount.BankInternalID
                    };

                    const aItems = SelectedItems.map(function (item) {
                        return {
                            Paymentline: item.Paymentline,
                            Paymentorder: item.Paymentorder
                        };
                    });

                    const oPayload = { ...oHeader, to_Line: aItems };

                    oModel.create("/PYMBATCH_Bank", oPayload, {
                        success: function (oDataCreate) {
                            oMainModel.setProperty("/BankValues", oDataCreate);

                            // Seçilen kalemlerin Paymentorder değerlerini logluyoruz
                            var aUniquePaymentOrders = [...new Set(SelectedItems.map(function (item) {
                                return item.Paymentorder;
                            }))];

                            aUniquePaymentOrders.forEach(function (sOrder) {
                                that._createUserLog(oModel, sOrder, "", "TAYIN_EDILDI");
                            });

                            // Önce kalem statülerini ve ardından Header toplam değerleri Promise ile yönetiyoruz
                            that.ItemStatus()
                                .then(function () {
                                    sap.ui.core.BusyIndicator.hide();
                                    sap.m.MessageBox.success("Tayin Etme işlemi başarılı.", {
                                        onClose: function () {
                                            if (typeof that.updateAllSelectedIbans === "function") {
                                                that.updateAllSelectedIbans();
                                            }
                                            if (typeof that._closeAndClearDialog === "function") {
                                                that._closeAndClearDialog();
                                            }
                                            if (typeof that._clearFiltersAndCloseDialog === "function") {
                                                that._clearFiltersAndCloseDialog();
                                            }
                                        }
                                    });
                                })
                                .catch(function (err) {
                                    sap.ui.core.BusyIndicator.hide();
                                    sap.m.MessageBox.error("Paket oluşturuldu ancak kalem durumları veya toplam hesaplamaları sırasında arka planda hata oluştu. Lütfen güncellemeleri kontrol ediniz.");
                                });
                        },
                        error: function (oError) {
                            sap.ui.core.BusyIndicator.hide();
                            var sErrorMsg = that._extractErrorMessage(oError, "Daha önce tayin edilen kalem seçtiniz veya sunucu hatası oluştu, lütfen kontrol ediniz.");
                            sap.m.MessageBox.error(sErrorMsg);
                        }
                    });

                },
                error: function (oError) {
                    sap.ui.core.BusyIndicator.hide();
                    sap.m.MessageBox.error("PaymentGroupAuth servisi okunurken hata oluştu. Lütfen bağlantınızı ve yetkilerinizi kontrol ediniz.");
                }
            });
        },

        ItemStatus: function () {
            var oMainModel = this.oMainModel;
            var aSelectedItems = oMainModel.getProperty("/SelectedItem");
            var oModel = this.getView().getModel();
            var that = this;

            return new Promise(function (resolve, reject) {
                var oGroupedItems = {};
                aSelectedItems.forEach(function (item) {
                    var sPayerCompany = item.Payercompany;
                    if (!oGroupedItems[sPayerCompany]) {
                        oGroupedItems[sPayerCompany] = [];
                    }
                    oGroupedItems[sPayerCompany].push(item);
                });
                oMainModel.setProperty("/oGroupedItems", oGroupedItems);

                var aUniqueOrders = [...new Set(aSelectedItems.map(item => item.Paymentorder))];
                var oGroupedResults = {};

                // 1. Header Okumaları
                var aReadPromises = aUniqueOrders.map(function (sPaymentorder) {
                    return new Promise(function (res) {
                        var sKeyPath = oModel.createKey("/Header", { Paymentorder: sPaymentorder });
                        oModel.read(sKeyPath, {
                            success: function (oData) {
                                oGroupedResults[sPaymentorder] = Array.isArray(oData.results) ? oData.results : [oData];
                                res();
                            },
                            error: function () {
                                console.error("Paymentorder " + sPaymentorder + " için Header verisi alınamadı.");
                                res();
                            }
                        });
                    });
                });

                // 2. Items Sayılarını Al
                var aItemCountPromises = aUniqueOrders.map(function (sPaymentorder) {
                    return new Promise(function (res) {
                        oModel.read("/Items", {
                            filters: [new sap.ui.model.Filter("Paymentorder", sap.ui.model.FilterOperator.EQ, sPaymentorder)],
                            success: function (oData) {
                                var iItemCount = oData.results.length;
                                var oItemCounts = oMainModel.getProperty("/ItemCounts");
                                if (!oItemCounts) oItemCounts = {};
                                oItemCounts[sPaymentorder] = iItemCount;
                                oMainModel.setProperty("/ItemCounts", oItemCounts);
                                res();
                            },
                            error: function () {
                                console.error("Paymentorder " + sPaymentorder + " için kalem sayısı alınamadı.");
                                res();
                            }
                        });
                    });
                });

                var oSummaryPerCompany = {};
                Object.entries(oGroupedItems).forEach(([sCompanyCode, aItems]) => {
                    var fTotalAmount = aItems.reduce((sum, item) => sum + parseFloat(item.Amount ? item.Amount.toString().replace(/,/g, ".") : "0"), 0);
                    oSummaryPerCompany[sCompanyCode] = { itemCount: aItems.length, totalAmount: fTotalAmount };
                });
                oMainModel.setProperty("/oSummaryPerCompany", oSummaryPerCompany);

                // 3. Status Güncellemeleri
                var aUpdatePromises = aSelectedItems.map(function (oItem) {
                    return new Promise(function (res) {
                        var sKeyPath = oModel.createKey("/Items", {
                            Paymentorder: oItem.Paymentorder,
                            Paymentline: oItem.Paymentline
                        });

                        oModel.read(sKeyPath, {
                            success: function (oData, oResponse) {
                                var sETag = oResponse.headers["etag"];
                                var oPayload = {
                                    Paymentorder: oItem.Paymentorder,
                                    Paymentline: oItem.Paymentline,
                                    Status: "40"
                                };
                                oModel.update(sKeyPath, oPayload, {
                                    headers: { "If-Match": sETag },
                                    success: function () {
                                        res();
                                    },
                                    error: function () {
                                        console.error("Status güncellemesi hatası: " + oItem.Paymentorder);
                                        res();
                                    }
                                });
                            },
                            error: function () {
                                console.error("ETag okuma hatası: " + oItem.Paymentorder);
                                res();
                            }
                        });
                    });
                });

                // Tüm işlemlerin birbirini beklemesi
                Promise.all([...aReadPromises, ...aItemCountPromises, ...aUpdatePromises])
                    .then(function () {
                        that.TotalValues(aSelectedItems)
                            .then(resolve)
                            .catch(reject);
                    })
                    .catch(function (err) {
                        reject(err);
                    });
            });
        },

        /**
         * @description Tablo kayıtlarında oluşabilecek NaN hatalarını önleyip kalem değerlerini Header'a kaydeder.
         * Developer: Oğuzhan Kenar
         * Date: 2026-04-08
         * @param {Array} aSelectedItems
         * @returns {Promise} 
         */
        TotalValues: function (aSelectedItems) {
            var oMainModel = this.oMainModel;
            var oModel = this.getView().getModel();

            return new Promise(function (resolve, reject) {
                var BankValues = oMainModel.getProperty("/BankValues");

                if (!BankValues || !BankValues.Paymentbatch) {
                    reject(new Error("Ödeme paketi tanıtıcısı (Paymentbatch) modelde bulunamadı."));
                    return;
                }

                var sPaymentbatch = BankValues.Paymentbatch;
                var totalitem = aSelectedItems.length;
                var formattedTotalItem = totalitem.toString();
                var totalAmount = 0;

                aSelectedItems.forEach(function (item) {
                    var amountStr = item.Amount ? item.Amount.toString().replace(/,/g, ".") : "0";
                    var parsedAmount = parseFloat(amountStr);

                    if (!isNaN(parsedAmount)) {
                        totalAmount += parsedAmount;
                    }
                });

                var oNumberFormat = sap.ui.core.format.NumberFormat.getFloatInstance({
                    groupingEnabled: true,
                    groupingSeparator: ".",
                    decimalSeparator: ",",
                    minFractionDigits: 2,
                    maxFractionDigits: 2
                });

                var formattedTotalAmountUI = oNumberFormat.format(totalAmount);

                var oPayload = {
                    TotalItem: formattedTotalItem,
                    TotalAmount: formattedTotalAmountUI
                };

                var sPath = "/PYMBATCH_Bank(Paymentbatch='" + sPaymentbatch + "')";

                oModel.update(sPath, oPayload, {
                    success: function () {
                        resolve();
                    },
                    error: function (oError) {
                        console.error("TotalValues Update Error:", oError);
                        reject(oError);
                    }
                });
            });
        },

        _closeAndClearDialog: function () {
            if (this.pDialog) {
                this.pDialog.close();
                this.pDialog.destroy();
                this.pDialog = null;
            }

            this.oMainModel.setProperty("/selectedBankAccount", {});
            this.oMainModel.setProperty("/SelectedItems", []);
            this.oMainModel.setProperty("/selectedPaymentType", []);
        },

        _clearFiltersAndCloseDialog: function () {
            this._clearAllFilters();
            this._closeAndClearDialog();
        },

        onCloseValueHelpDialog: function () {
            this._oValueHelpDialogPayment.close();
            this._clearValueHelpFilters();
        },

        onCloseValueHelpDialogs: function () {
            this._oValueHelpDialog.close();
            this._clearValueHelpFilters();
        },

        onCloseDialog: function () {
            this.pDialog.close();
            this._clearValueHelpFilters();
        },

        onTabSelect: function (oEvent) {
            var sSelectedKey = oEvent.getParameter("selectedKey");
            var oModel = this.getModel("viewModel");

            if (sSelectedKey === "tab0") {
                oModel.setProperty("/assignButtonEnabled", false);
            } else {
                oModel.setProperty("/assignButtonEnabled", true);
            }
        },

        onApplyFilters: function (oEvent) {
            var oModel = this.getView().getModel("mainModel");

            var aAllData = oModel.getProperty("/AllData");
            if (!aAllData) {
                aAllData = oModel.getProperty("/I_HouseBankAccountStdVH");
                oModel.setProperty("/AllData", aAllData);
            }
            var normalizeText = function (text) {
                if (!text) return "";
                return text
                    .toUpperCase()
                    .replace(/İ/g, 'I')
                    .replace(/I/g, 'I')
                    .replace(/Ş/g, 'S')
                    .replace(/Ğ/g, 'G')
                    .replace(/Ü/g, 'U')
                    .replace(/Ö/g, 'O')
                    .replace(/Ç/g, 'C');
            };

            var sCurrency = normalizeText(sap.ui.getCore().byId("currencyFilter") ? sap.ui.getCore().byId("currencyFilter").getValue() : "");
            var sIban = normalizeText(sap.ui.getCore().byId("ibanFilter") ? sap.ui.getCore().byId("ibanFilter").getValue() : "");
            var sCompanyCode = normalizeText(sap.ui.getCore().byId("companyCodeFilter") ? sap.ui.getCore().byId("companyCodeFilter").getValue() : "");
            var sCompanyName = normalizeText(sap.ui.getCore().byId("companyNameFilter") ? sap.ui.getCore().byId("companyNameFilter").getValue() : "");
            var sAccountName = normalizeText(sap.ui.getCore().byId("accountNameFilter") ? sap.ui.getCore().byId("accountNameFilter").getValue() : "");
            var sAccountNumber = normalizeText(sap.ui.getCore().byId("accountNumberFilter") ? sap.ui.getCore().byId("accountNumberFilter").getValue() : "");
            var sBankCode = normalizeText(sap.ui.getCore().byId("bankCodeFilter") ? sap.ui.getCore().byId("bankCodeFilter").getValue() : "");
            var sBankName = normalizeText(sap.ui.getCore().byId("bankNameFilter") ? sap.ui.getCore().byId("bankNameFilter").getValue() : "");

            var aFilteredData = aAllData.filter(function (item) {
                return (
                    (!sIban || normalizeText(item.IBAN).includes(sIban)) &&
                    (!sCurrency || normalizeText(item.BankAccountCurrency).includes(sCurrency)) &&
                    (!sCompanyCode || normalizeText(item.CompanyCode).includes(sCompanyCode)) &&
                    (!sCompanyName || normalizeText(item.CompanyCodeName).includes(sCompanyName)) &&
                    (!sAccountName || normalizeText(item.BankAccountDescription).includes(sAccountName)) &&
                    (!sAccountNumber || normalizeText(item.BankAccountNumber).includes(sAccountNumber)) &&
                    (!sBankCode || normalizeText(item.BankNumber).includes(sBankCode)) &&
                    (!sBankName || normalizeText(item.BankName).includes(sBankName))
                );
            });

            oModel.setProperty("/I_HouseBankAccountStdVH", aFilteredData);
        },

        _resetDialogData: function () {
            this.oMainModel.setProperty("/selectedBankAccount", {});
            this.oMainModel.setProperty("/selectedPaymentType", []);
            this.oMainModel.setProperty("/selectedPaymentDate", "");
            this._clearAllFilters();
        },

        onInputToUpperCase: function (oEvent) {
            var oInput = oEvent.getSource();
            var sValue = oInput.getValue().toUpperCase();
            oInput.setValue(sValue);
        },

        hideBusyIndicator: function () {
            BusyIndicator.hide();
        },

        showBusyIndicator: function (iDuration, iDelay) {
            BusyIndicator.show(iDelay);
            if (iDuration && iDuration > 0) {
                if (this._sTimeoutId) {
                    clearTimeout(this._sTimeoutId);
                    this._sTimeoutId = null;
                }
                this._sTimeoutId = setTimeout(
                    function () {
                        this.hideBusyIndicator();
                    }.bind(this),
                    iDuration
                );
            }
        },

        onTopluEtkinlestir: function (oEvent) {
            var oExtensionAPI = this.extensionAPI;
            var aContexts = oExtensionAPI.getSelectedContexts();
            var oModel = this.getView().getModel();
            var that = this;

            if (!aContexts || aContexts.length === 0) {
                sap.m.MessageToast.show("Lütfen etkinleştirmek istediğiniz kaydı seçin.");
                return;
            }

            var sUsername = "";
            if (sap.ushell && sap.ushell.Container) {
                sUsername = sap.ushell.Container.getUser().getFullName();
            }

            var sAuthPath = oModel.createKey("/Button", {
                Username: sUsername
            });

            oExtensionAPI.securedExecution(function () {
                return new Promise(function (resolve, reject) {

                    oModel.read(sAuthPath, {
                        success: function (oData) {

                            if (oData.OPYTopluEtkinlestir === true) {

                                oExtensionAPI.invokeActions("active", aContexts)
                                    .then(function () {
                                        aContexts.forEach(function (oContext) {
                                            var sPaymentbatch = oContext.getProperty("Paymentbatch");
                                            that._createUserLog(oModel, sPaymentbatch, sUsername, "TOPLU_ETKINLESTIRILDI");
                                        });
                                        oExtensionAPI.refreshTable();
                                        resolve();
                                    })
                                    .catch(function (oError) {
                                        sap.m.MessageBox.error("İşlem sırasında bir backend hatası oluştu. Lütfen tekrar deneyiniz.");
                                        reject(oError);
                                    });

                            } else {
                                sap.m.MessageBox.error("Bu işlemi gerçekleştirmek için 'Toplu Etkinleştir' yetkiniz bulunmamaktadır.");
                                reject();
                            }
                        },
                        error: function (oError) {
                            sap.m.MessageBox.error("Kullanıcı yetki tablosunda bulunamadı. Bu işlemi gerçekleştirmek için yetkiniz bulunmamaktadır.");
                            reject(oError);
                        }
                    });
                });
            });
        },

        onDeleteButton: function () {
            var oModel = this.getView().getModel();
            var aContexts = this.extensionAPI.getSelectedContexts();
            var that = this;

            if (!aContexts.length) {
                sap.m.MessageBox.warning("Lütfen silmek için en az bir öğe seçin.");
                return;
            }

            var sUsername = "";
            if (sap.ushell && sap.ushell.Container) {
                sUsername = sap.ushell.Container.getUser().getFullName();
            }

            var sAuthPath = oModel.createKey("/Button", {
                Username: sUsername
            });

            oModel.read(sAuthPath, {
                success: function (oData) {

                    if (oData.OPYTalimatSil === true) {

                        var aBatches = aContexts.map(oContext => oContext.getObject().Paymentbatch);

                        that.updateItemStatus(aBatches)
                            .then(() => {
                                console.log("Status güncellemeleri tamamlandı, şimdi silme işlemi başlatılıyor.");
                                return that.deleteBatchData(aBatches);
                            })
                            .then(() => {
                                aBatches.forEach(function (sBatch) {
                                    that._createUserLog(oModel, sBatch, sUsername, "SILINDI");
                                });
                                sap.m.MessageBox.success("Seçilen kalemler başarıyla güncellendi ve silindi.");
                            })
                            .catch(error => {
                                console.error("Hata oluştu:", error);
                            });

                    } else {
                        sap.m.MessageBox.error("Bu işlemi gerçekleştirmek için 'Sil' yetkiniz bulunmamaktadır.");
                    }
                },
                error: function (oError) {
                    sap.m.MessageBox.error("Kullanıcı yetki tablosunda bulunamadı. Bu işlemi gerçekleştirmek için yetkiniz bulunmamaktadır.");
                }
            });
        },

        updateItemStatus: function (paymentBatches) {
            var oModel = this.getView().getModel();
            var that = this;

            var aReadPromises = paymentBatches.map(function (paymentBatch) {
                return new Promise(function (resolve, reject) {
                    oModel.read("/PYMBATCH_Line", {
                        filters: [new sap.ui.model.Filter("Paymentbatch", sap.ui.model.FilterOperator.EQ, paymentBatch)],
                        success: function (oData) {
                            if (!oData.results || oData.results.length === 0) {
                                console.warn("Güncellenecek `PYMBATCH_Line` kaydı bulunamadı.");
                                resolve([]);
                                return;
                            }

                            var paymentOrders = oData.results.map(item => ({
                                Paymentorder: item.Paymentorder,
                                Paymentline: item.Paymentline
                            }));

                            resolve(paymentOrders);
                        },
                        error: function (oError) {
                            console.error("Hata oluştu:", oError);
                            reject(oError);
                        }
                    });
                });
            });

            return Promise.all(aReadPromises)
                .then(function (allPaymentOrders) {
                    var flatList = [].concat(...allPaymentOrders);

                    if (flatList.length === 0) {
                        console.warn("Hiçbir güncellenecek kayıt bulunamadı, işlem iptal ediliyor.");
                        return Promise.resolve();
                    }

                    let updatePromises = flatList.map(function (order) {
                        return new Promise(function (resolve, reject) {
                            var sKeyPath = oModel.createKey("/Items", {
                                Paymentorder: order.Paymentorder,
                                Paymentline: order.Paymentline
                            });

                            oModel.read(sKeyPath, {
                                success: function (oData, oResponse) {
                                    var sETag = oResponse.headers["etag"];

                                    var oPayload = {
                                        Paymentorder: order.Paymentorder,
                                        Paymentline: order.Paymentline,
                                        Status: "30",
                                        SelectedIban: ""
                                    };

                                    oModel.update(sKeyPath, oPayload, {
                                        headers: {
                                            "If-Match": sETag
                                        },
                                        success: function () {
                                            console.log("Status başarıyla güncellendi: ", order.Paymentorder);
                                            resolve();
                                        },
                                        error: function (oError) {
                                            console.error("Status güncelleme hatası:", oError);
                                            MessageBox.error("Status güncellemesi sırasında bir hata oluştu.");
                                            reject(oError);
                                        }
                                    });
                                },
                                error: function () {
                                    console.error("ETag alınırken hata oluştu.");
                                    MessageBox.error("ETag alınırken bir hata oluştu.");
                                    reject();
                                }
                            });
                        });
                    });

                    return Promise.all(updatePromises);
                });
        },

        deleteBatchData: function (paymentBatches) {
            var that = this;
            this.updateBankTable(paymentBatches)
                .then(() => {
                    console.log("PYMBATCH_Bank güncellemesi tamamlandı, şimdi PYMBATCH_Line güncellenecek.");
                    return that.updateLineTable(paymentBatches);
                })
                .then(() => {
                    console.log("PYMBATCH_Line güncellemesi de tamamlandı.");
                    MessageBox.success("Seçilen veriler başarıyla güncellendi.");
                })
                .catch(error => {
                    console.error("Hata oluştu:", error);
                });
        },

        updateBankTable: function (paymentBatches) {
            var oModel = this.getView().getModel();
            var sPath = "/PYMBATCH_Bank('" + paymentBatches + "')";

            sap.m.MessageBox.confirm("Bu kaydı silmek istediğinizden emin misiniz?", {
                actions: [sap.m.MessageBox.Action.YES, sap.m.MessageBox.Action.NO],
                onClose: function (oAction) {
                    if (oAction === sap.m.MessageBox.Action.YES) {
                        oModel.remove(sPath, {
                            success: function () {
                                sap.m.MessageToast.show("Kayıt başarıyla silindi.");
                            },
                            error: function (oError) {
                                sap.m.MessageBox.error("Silme işlemi sırasında hata oluştu!");
                            }
                        });
                    }
                }
            });
        },

        updateAllSelectedIbans: function () {
            var that = this;
            var oModel = this.getOwnerComponent().getModel();

            oModel.read("/PYMBATCH_Bank", {
                success: function (oBankData) {
                    if (!oBankData.results || oBankData.results.length === 0) {
                        MessageBox.warning("PYMBATCH_Bank tablosunda kayıt bulunamadı.");
                        return;
                    }

                    var aPaymentbatchIbanMap = [];
                    oBankData.results.forEach(function (oBank) {
                        if (oBank.Paymentbatch && oBank.IBAN) {
                            aPaymentbatchIbanMap.push({
                                Paymentbatch: oBank.Paymentbatch,
                                IBAN: oBank.IBAN
                            });
                        }
                    });

                    if (aPaymentbatchIbanMap.length === 0) {
                        MessageBox.warning("PYMBATCH_Bank tablosunda geçerli Paymentbatch-IBAN eşleştirmesi bulunamadı.");
                        return;
                    }

                    oModel.read("/PYMBATCH_Line", {
                        success: function (oLineData) {
                            if (!oLineData.results || oLineData.results.length === 0) {
                                MessageBox.warning("PYMBATCH_Line tablosunda kayıt bulunamadı.");
                                return;
                            }

                            var aPaymentbatchOrderLineMap = [];
                            oLineData.results.forEach(function (oLine) {
                                if (oLine.Paymentbatch && oLine.Paymentorder && oLine.Paymentline) {
                                    aPaymentbatchOrderLineMap.push({
                                        Paymentbatch: oLine.Paymentbatch,
                                        Paymentorder: oLine.Paymentorder,
                                        Paymentline: oLine.Paymentline
                                    });
                                }
                            });

                            if (aPaymentbatchOrderLineMap.length === 0) {
                                MessageBox.warning("PYMBATCH_Line tablosunda geçerli eşleştirme bulunamadı.");
                                return;
                            }

                            var aFinalMapping = [];
                            aPaymentbatchOrderLineMap.forEach(function (oOrderLine) {
                                var oMatchingBank = aPaymentbatchIbanMap.find(function (oBank) {
                                    return oBank.Paymentbatch === oOrderLine.Paymentbatch;
                                });

                                if (oMatchingBank && oOrderLine.Paymentorder && oOrderLine.Paymentline) {
                                    aFinalMapping.push({
                                        Paymentorder: String(oOrderLine.Paymentorder),
                                        Paymentline: oOrderLine.Paymentline,
                                        SelectedIban: oMatchingBank.IBAN
                                    });
                                }
                            });

                            if (aFinalMapping.length === 0) {
                                MessageBox.warning("Güncellenecek IBAN eşleştirmesi bulunamadı.");
                                return;
                            }

                            that.executeIbanUpdates(aFinalMapping);

                        },
                        error: function (oError) {
                            console.error("PYMBATCH_Line tablosundan veri alınırken hata:", oError);
                            MessageBox.error("PYMBATCH_Line tablosundan veri alınırken bir hata oluştu.");
                        }
                    });
                },
                error: function (oError) {
                    console.error("PYMBATCH_Bank tablosundan veri alınırken hata:", oError);
                    MessageBox.error("PYMBATCH_Bank tablosundan veri alınırken bir hata oluştu.");
                }
            });
        },

        executeIbanUpdates: function (aUpdates) {
            var that = this;
            var oModel = this.getOwnerComponent().getModel();

            oModel.setUseBatch(true);

            var iSuccessCount = 0;
            var iErrorCount = 0;
            var aFailedItems = [];
            var aPromises = [];

            aUpdates.forEach(function (oUpdate) {
                var oPromise = new Promise(function (resolve, reject) {
                    if (!oUpdate.Paymentorder || oUpdate.Paymentline === undefined || oUpdate.Paymentline === null) {
                        console.error("Eksik key alanları:", oUpdate);
                        iErrorCount++;
                        aFailedItems.push({
                            item: oUpdate,
                            error: "Paymentorder veya Paymentline eksik"
                        });
                        resolve();
                        return;
                    }

                    var sItemPath = "/Items(Paymentorder='" + oUpdate.Paymentorder + "',Paymentline=" + oUpdate.Paymentline + ")";

                    oModel.read(sItemPath, {
                        success: function (oData, oResponse) {
                            var sETag = oResponse.headers["etag"] || "*";

                            var oUpdateData = {
                                SelectedIban: oUpdate.SelectedIban,
                                Paymentorder: oUpdate.Paymentorder,
                                Paymentline: oUpdate.Paymentline
                            };

                            oModel.update(sItemPath, oUpdateData, {
                                headers: {
                                    "If-Match": sETag
                                },
                                success: function () {
                                    iSuccessCount++;
                                    resolve();
                                },
                                error: function (oError) {
                                    console.error("Kayıt güncellenirken hata:", oError, "Path:", sItemPath, "ETag:", sETag);
                                    iErrorCount++;
                                    aFailedItems.push({
                                        item: oUpdate,
                                        path: sItemPath,
                                        error: "Kayıt güncellenirken hata oluştu: " + (oError.message || oError.statusText || "Bilinmeyen hata")
                                    });
                                    resolve();
                                }
                            });
                        },
                        error: function (oError) {
                            console.error("Kayıt okunurken hata:", oError, "Path:", sItemPath);
                            iErrorCount++;
                            aFailedItems.push({
                                item: oUpdate,
                                path: sItemPath,
                                error: "Kayıt okunurken hata oluştu: " + (oError.message || oError.statusText || "Bilinmeyen hata")
                            });
                            resolve();
                        }
                    });
                });

                aPromises.push(oPromise);
            });

            Promise.all(aPromises).then(function () {
            }).catch(function (oError) {
                BusyIndicator.hide();
                console.error("Güncelleme işlemi sırasında beklenmeyen hata:", oError);
                MessageBox.error("Güncelleme işlemi sırasında beklenmeyen bir hata oluştu.");
            });
        },

        onFilterChange: function (oEvent) {
            if (this._filterTimeout) {
                clearTimeout(this._filterTimeout);
            }

            var that = this;
            this._filterTimeout = setTimeout(function () {
                that.onApplyFilters();
            }, 300);
        },

        _clearAllFilters: function () {
            var oModel = this.getView().getModel("mainModel");

            var aAllData = oModel.getProperty("/AllData");
            if (aAllData) {
                oModel.setProperty("/I_HouseBankAccountStdVH", aAllData);
            }

            if (this._oValueHelpDialog) {
                this._clearValueHelpFilters();
            }

            if (this._filterTimeout) {
                clearTimeout(this._filterTimeout);
                this._filterTimeout = null;
            }
        },

        _clearValueHelpFilters: function () {
            var oModel = this.getView().getModel("mainModel");

            var aAllData = oModel.getProperty("/AllData");
            if (aAllData) {
                oModel.setProperty("/I_HouseBankAccountStdVH", aAllData);
            }

            var oDialog = this._oValueHelpDialog;
            if (!oDialog) return;

            var aInputs = oDialog.findAggregatedObjects(true, function (oControl) {
                return oControl.isA("sap.m.Input") || oControl.isA("sap.m.ComboBox");
            });

            aInputs.forEach(function (oInput) {
                oInput.setValue("");
            });
        },

        _createUserLog: function (oModel, sPaymentOrderOrBatch, sUsername, sLogAction) {
            var finalPaymentOrder = (sPaymentOrderOrBatch && sPaymentOrderOrBatch !== "") ? String(sPaymentOrderOrBatch) : "99999";

            if (!sUsername && sap.ushell && sap.ushell.Container && sap.ushell.Container.getUser) {
                var oUserInfo = sap.ushell.Container.getUser();
                sUsername = oUserInfo.getFullName() || oUserInfo.getId();
            }

            var logPayload = {
                Paymentorder: finalPaymentOrder,
                Username: sUsername || "",
                LogAction: sLogAction
            };

            oModel.create("/UserLog", logPayload, {
                success: function () {
                    console.log("Log iletildi. Order/Batch: " + finalPaymentOrder + " | Aksiyon: " + sLogAction + " | Kullanıcı: " + sUsername);
                },
                error: function (err) {
                    console.error("Log oluşturulamadı:", err);
                }
            });
        },

        _extractErrorMessage: function (oError, sDefaultMsg) {
            var sMsg = sDefaultMsg || "İşlem sırasında bir hata oluştu.";
            if (!oError) {
                return sMsg;
            }
            try {
                if (oError.responseText) {
                    var oParsed = JSON.parse(oError.responseText);
                    if (oParsed.error) {
                        if (oParsed.error.message && oParsed.error.message.value) {
                            sMsg = oParsed.error.message.value;
                        } else if (typeof oParsed.error.message === "string") {
                            sMsg = oParsed.error.message;
                        }
                        if (oParsed.error.innererror && oParsed.error.innererror.errordetails && oParsed.error.innererror.errordetails.length > 0) {
                            var aDetails = oParsed.error.innererror.errordetails
                                .filter(function (d) { return d.message && d.message !== sMsg; })
                                .map(function (d) { return d.message; });
                            if (aDetails.length > 0) {
                                sMsg += "\n" + aDetails.join("\n");
                            }
                        }
                    }
                } else if (oError.message) {
                    sMsg = oError.message;
                }
            } catch (e) {
                if (typeof oError.responseText === "string" && oError.responseText.indexOf("<message") !== -1) {
                    var match = oError.responseText.match(/<message[^>]*>([\s\S]*?)<\/message>/i);
                    if (match && match[1]) {
                        sMsg = match[1];
                    }
                } else if (oError.message) {
                    sMsg = oError.message;
                }
            }
            return sMsg;
        },

        onValueHelpPaymentGroup: function (oEvent) {
            var oView = this.getView();
            var oInput = oEvent.getSource();

            if (!this._pPaymentGroupDialog) {
                this._pPaymentGroupDialog = Fragment.load({
                    id: oView.getId(),
                    name: "com/erenho/project/ext/fragment/PaymentGroupValueHelp",
                    controller: this
                }).then(function (oDialog) {
                    oView.addDependent(oDialog);
                    return oDialog;
                }.bind(this)).catch(function (oError) {
                    MessageBox.error("Dialog bileşeni yüklenirken sistemsel bir hata oluştu.", {
                        title: "Hata",
                        details: oError.message || oError
                    });
                }.bind(this));
            }

            this._pPaymentGroupDialog.then(function (oDialog) {
                var oBinding = oDialog.getBinding("items");
                if (oBinding) {
                    oBinding.filter([]);
                }
                oDialog.open();
            });
        },

        onValueHelpSearchPaymentGroup: function (oEvent) {
            var sValue = oEvent.getParameter("value");
            var oFilter = new Filter({
                filters: [
                    new Filter("Paymentgroup", FilterOperator.Contains, sValue),
                    new Filter("Companycode", FilterOperator.Contains, sValue)
                ],
                and: false
            });

            var oBinding = oEvent.getSource().getBinding("items");

            try {
                oBinding.filter([oFilter]);
            } catch (oError) {
                MessageBox.error("Filtreleme sırasında bir hata oluştu. Lütfen tekrar deneyin.");
            }
        },

        onValueHelpConfirmPaymentGroup: function (oEvent) {
            var oSelectedItem = oEvent.getParameter("selectedItem");
            var oInput = this.byId("paymentGroupInput");

            if (oSelectedItem) {
                var sTitle = oSelectedItem.getTitle();
                oInput.setValue(sTitle);
                oInput.fireChange({ value: sTitle });
                sap.m.MessageToast.show("Seçim başarıyla uygulandı.");
            }

            var oBinding = oEvent.getSource().getBinding("items");
            if (oBinding) {
                oBinding.filter([]);
            }
        },

        onValueHelpClosePaymentGroup: function (oEvent) {
            var oBinding = oEvent.getSource().getBinding("items");
            if (oBinding) {
                oBinding.filter([]);
            }
        }

    };
});