import React, { useState, useEffect } from 'react';
import { Table, Button, Modal, Form, Input, InputNumber, Tag, message, Space, Popconfirm, Image } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, QrcodeOutlined, ReloadOutlined } from '@ant-design/icons';
import request from '../utils/request';

function Tables() {
  const [tables, setTables] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingTable, setEditingTable] = useState(null);
  const [qrModalVisible, setQrModalVisible] = useState(false);
  const [currentQrCode, setCurrentQrCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [form] = Form.useForm();

  useEffect(() => {
    loadTables();
  }, []);

  const loadTables = async () => {
    try {
      const response = await request.get('/tables');
      setTables(response.data);
    } catch (error) {
      console.error('加载桌台失败:', error);
    }
  };

  const handleAdd = () => {
    setEditingTable(null);
    form.resetFields();
    setModalVisible(true);
  };

  const handleEdit = (record) => {
    setEditingTable(record);
    form.setFieldsValue(record);
    setModalVisible(true);
  };

  const handleDelete = async (id) => {
    try {
      await request.delete(`/tables/${id}`);
      message.success('删除成功');
      loadTables();
    } catch (error) {
      console.error('删除失败:', error);
    }
  };

  const handleSubmit = async (values) => {
    setLoading(true);
    try {
      if (editingTable) {
        await request.put(`/tables/${editingTable._id}`, values);
        message.success('修改成功');
      } else {
        await request.post('/tables', values);
        message.success('添加成功');
      }
      setModalVisible(false);
      loadTables();
    } catch (error) {
      console.error('提交失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleResetStatus = async (id) => {
    try {
      await request.put(`/tables/${id}/reset`);
      message.success('状态已重置');
      loadTables();
    } catch (error) {
      console.error('重置失败:', error);
    }
  };

  const handleShowQrCode = async (record) => {
    try {
      if (record.qrCode) {
        setCurrentQrCode(record.qrCode);
      } else {
        const response = await request.get(`/tables/${record._id}/qrcode`);
        setCurrentQrCode(response.data.qrCode);
      }
      setQrModalVisible(true);
    } catch (error) {
      console.error('获取二维码失败:', error);
    }
  };

  const columns = [
    {
      title: '桌台号',
      dataIndex: 'tableNumber',
      key: 'tableNumber',
    },
    {
      title: '桌台名称',
      dataIndex: 'name',
      key: 'name',
      render: (text) => text || '-',
    },
    {
      title: '座位数',
      dataIndex: 'seatCount',
      key: 'seatCount',
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status) => (
        <Tag color={status === 'free' ? 'green' : 'orange'}>
          {status === 'free' ? '空闲' : '占用'}
        </Tag>
      ),
    },
    {
      title: '操作',
      key: 'action',
      render: (_, record) => (
        <Space size="small">
          <Button
            type="link"
            icon={<QrcodeOutlined />}
            onClick={() => handleShowQrCode(record)}
          >
            二维码
          </Button>
          <Button
            type="link"
            icon={<ReloadOutlined />}
            onClick={() => handleResetStatus(record._id)}
          >
            重置
          </Button>
          <Button
            type="link"
            icon={<EditOutlined />}
            onClick={() => handleEdit(record)}
          >
            编辑
          </Button>
          <Popconfirm
            title="确定要删除这个桌台吗？"
            onConfirm={() => handleDelete(record._id)}
            okText="确定"
            cancelText="取消"
          >
            <Button type="link" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div className="card-header">
        <div className="page-title" style={{ marginBottom: 0 }}>桌台管理</div>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
          添加桌台
        </Button>
      </div>

      <Table
        columns={columns}
        dataSource={tables}
        rowKey="_id"
        pagination={false}
      />

      <Modal
        title={editingTable ? '编辑桌台' : '添加桌台'}
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
        >
          <Form.Item
            name="tableNumber"
            label="桌台号"
            rules={[{ required: true, message: '请输入桌台号' }]}
          >
            <Input placeholder="请输入桌台号" />
          </Form.Item>

          <Form.Item
            name="name"
            label="桌台名称"
          >
            <Input placeholder="请输入桌台名称（可选）" />
          </Form.Item>

          <Form.Item
            name="seatCount"
            label="座位数"
            rules={[{ required: true, message: '请输入座位数' }]}
          >
            <InputNumber
              min={1}
              style={{ width: '100%' }}
              placeholder="请输入座位数"
            />
          </Form.Item>

          <Form.Item>
            <Button type="primary" htmlType="submit" loading={loading} block>
              {editingTable ? '保存修改' : '添加'}
            </Button>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="桌台二维码"
        open={qrModalVisible}
        onCancel={() => setQrModalVisible(false)}
        footer={[
          <Button key="close" onClick={() => setQrModalVisible(false)}>
            关闭
          </Button>,
        ]}
      >
        <div style={{ textAlign: 'center' }}>
          <Image
            src={currentQrCode}
            alt="桌台二维码"
            style={{ width: 250, height: 250 }}
            preview={false}
          />
          <p style={{ marginTop: 16, color: '#666' }}>
            扫描二维码即可进入点餐页面
          </p>
        </div>
      </Modal>
    </div>
  );
}

export default Tables;
